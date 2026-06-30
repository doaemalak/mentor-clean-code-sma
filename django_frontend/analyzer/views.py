import json
import logging
import re

import requests
from django.shortcuts import render

from .forms import CodeAnalyzerForm

logger = logging.getLogger(__name__)

N8N_WEBHOOK_URL = (
    "http://localhost:5678/webhook/d61c3b3b-f0fc-4e38-ad4f-63afc74690d6"
)
REQUEST_TIMEOUT = 600  # secondes — Ollama + RAG peut prendre jusqu'à 5 min

# Capture tout bloc ```java ... ``` ou ``` ... ``` (balise de langage optionnelle)
_CODE_BLOCK_RE = re.compile(
    r"```(?:[a-zA-Z]+)?\s*\n?(.*?)```",
    re.DOTALL,
)

# Détecte un score numérique dans le texte ex: "Score : 78/100" ou "score: 78"
_SCORE_RE = re.compile(r"\bscore\s*[:\-–]\s*(\d{1,3})", re.IGNORECASE)

# Mots-clés indiquant que n8n a répondu en mode asynchrone (avant fin des agents)
_ASYNC_PATTERNS = re.compile(
    r"workflow was started|execution started|accepted",
    re.IGNORECASE,
)


def _score_to_grade(score: int) -> str:
    if score >= 90: return "A+"
    if score >= 80: return "A"
    if score >= 70: return "B"
    if score >= 60: return "C"
    if score >= 50: return "D"
    return "F"


def _is_async_response(data) -> bool:
    """
    Détecte si n8n a répondu immédiatement (mode asynchrone)
    avant que les agents IA aient terminé leur traitement.
    """
    # Cas {"message": "Workflow was started"}
    if isinstance(data, dict):
        return bool(_ASYNC_PATTERNS.search(data.get("message", "")))
    # Cas [{"output": "Workflow was started"}] — l'agent a renvoyé le message brut
    if isinstance(data, list) and data:
        first = data[0]
        if isinstance(first, dict):
            output = str(first.get("output", ""))
            return bool(_ASYNC_PATTERNS.search(output))
    return False


def _normalize_response(raw: dict | list) -> dict:
    """
    Transforme la réponse brute de n8n en dict exploitable par le template.

    Deux formats acceptés :

    Format A — clés explicites (Respond to Webhook en mode Fields) :
        {
            "corrected_code":  "public class ...",   ← sortie brute AI Agent1
            "mentor_feedback": "Pensez à ..."        ← sortie brute AI Agent2
        }

    Format B — clé unique legacy (fallback regex) :
        [{"output": "feedback ...\n\n```java\n...\n```"}]
    """
    # Dépiler la liste n8n si besoin
    if isinstance(raw, list):
        raw = raw[0] if raw else {}

    # ── Format A : clés explicites envoyées par Respond to Webhook ───────────
    corrected_code  = str(raw.get("corrected_code")  or "").strip()
    mentor_feedback = str(raw.get("mentor_feedback") or "").strip()

    if corrected_code or mentor_feedback:
        score_match = _SCORE_RE.search(mentor_feedback)
        score = int(score_match.group(1)) if score_match else int(raw.get("score") or 75)
        score = max(0, min(100, score))
        return {
            "corrected_code"       : corrected_code,
            "explanations"         : mentor_feedback or "Analyse générée par le système multi-agents.",
            "score"                : score,
            "grade"                : _score_to_grade(score),
            "issues"               : raw.get("issues") or [],
            "positive_observations": raw.get("positive_observations") or [],
            "agents_status"        : raw.get("agents_status") or {"AI_Agent1": "success", "AI_Agent2": "success"},
            "job_id"               : raw.get("job_id") or "SMA-Task",
        }

    # ── Format B : fallback regex sur clé 'output' ────────────────────────────
    output_text: str = (
        raw.get("output")
        or raw.get("text")
        or raw.get("message")
        or ""
    )

    code_blocks = _CODE_BLOCK_RE.findall(output_text)
    corrected_code = "\n\n".join(block.strip() for block in code_blocks)

    explanations = _CODE_BLOCK_RE.sub("", output_text).strip()
    explanations = re.sub(r"\n{3,}", "\n\n", explanations).strip()

    score_match = _SCORE_RE.search(output_text)
    score = int(score_match.group(1)) if score_match else int(raw.get("score") or 75)
    score = max(0, min(100, score))

    return {
        "corrected_code"       : corrected_code,
        "explanations"         : explanations or "Analyse générée par le système multi-agents.",
        "score"                : score,
        "grade"                : _score_to_grade(score),
        "issues"               : raw.get("issues") or [],
        "positive_observations": raw.get("positive_observations") or [],
        "agents_status"        : raw.get("agents_status") or {"Mentor_Socratique": "success"},
        "job_id"               : raw.get("job_id") or "SMA-Task",
    }


def analyze(request):
    form = CodeAnalyzerForm()
    result = None
    error = None
    original_code = ""

    if request.method == "POST":
        form = CodeAnalyzerForm(request.POST)
        if form.is_valid():
            original_code = form.cleaned_data["source_code"]
            student_id = form.cleaned_data.get("student_id") or "anonymous"

            payload = {
                "student_id" : student_id,
                "language"   : "java",
                "source_code": original_code,
            }

            try:
                response = requests.post(
                    N8N_WEBHOOK_URL,
                    json=payload,
                    timeout=REQUEST_TIMEOUT,
                    headers={"Content-Type": "application/json"},
                )
                response.raise_for_status()
                raw_data = response.json()

                # ── Détection du mode asynchrone n8n ──────────────────────────
                # Si n8n répond "Workflow was started" c'est que le webhook
                # est configuré en mode "On Received" au lieu de "Last Node".
                # La correction est côté n8n (voir instructions ci-dessous).
                if _is_async_response(raw_data):
                    error = (
                        "⚙️ Configuration n8n requise : le webhook répond avant "
                        "la fin des agents IA. "
                        "Solution → dans le noeud Webhook, changez "
                        "\"Response Mode\" de \"On Received\" vers \"Last Node\", "
                        "puis sauvegardez et republiez le workflow."
                    )
                else:
                    result = _normalize_response(raw_data)
                    result["original_code"] = original_code

            except requests.exceptions.Timeout:
                error = (
                    f"Le pipeline n'a pas répondu en {REQUEST_TIMEOUT}s. "
                    "Ollama est peut-être en cours de chargement — réessayez."
                )
            except requests.exceptions.ConnectionError:
                error = (
                    "Impossible de contacter n8n (localhost:5678). "
                    "Vérifiez que n8n est démarré et le workflow publié (Published)."
                )
            except requests.exceptions.HTTPError as exc:
                error = (
                    f"n8n a retourné HTTP {exc.response.status_code}. "
                    "Vérifiez que le webhook est actif dans votre workflow."
                )
            except (json.JSONDecodeError, ValueError):
                error = (
                    "La réponse de n8n n'est pas un JSON valide. "
                    "Vérifiez le noeud de sortie de votre workflow."
                )
            except Exception as exc:
                logger.exception("Erreur inattendue lors de l'appel n8n")
                error = f"Erreur inattendue : {exc}"

    return render(request, "analyzer/index.html", {
        "form"         : form,
        "result"       : result,
        "error"        : error,
        "original_code": original_code,
    })
