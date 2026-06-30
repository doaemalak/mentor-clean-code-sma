# Learning Log : Défis Techniques et Résolutions

**Projet** : Mentor Clean Code — Système Multi-Agents (SMA)  
**Étudiantes** : Douaa Soualhine · Douae Malak  
**Filière** : Ingénierie de l'Intelligence Artificielle — EMSI  
**Date** : 15 mai 2026  

---

## Introduction

Ce journal d'apprentissage retrace les cinq défis techniques majeurs rencontrés
lors du développement de la plateforme **Mentor Clean Code**, un système
multi-agents orchestrant Django, n8n, Ollama et Qdrant pour l'analyse
pédagogique automatisée de code Java.

Chaque entrée suit une structure analytique rigoureuse :
**Symptôme → Cause Racine → Résolution**.

---

## Défi 1 — Désynchronisation du Webhook n8n

### Symptôme

L'interface Django affichait systématiquement le message d'erreur suivant,
quel que soit le code soumis :

```
⚙️ Configuration n8n requise : le webhook répond avant la fin des agents IA.
```

En inspectant la réponse HTTP brute reçue par `views.py`, on observait :

```json
{ "message": "Workflow was started" }
```

Le pipeline retournait cette réponse en quelques millisecondes, bien avant
que les agents Ollama n'aient produit leurs sorties.

### Cause Racine

Le nœud **Webhook** de n8n était configuré en mode `Immediately` (anciennement
nommé `On Received`). Dans ce mode, n8n acquitte la requête HTTP dès sa
réception et exécute le workflow de façon **asynchrone** en arrière-plan.
Django recevait donc un accusé de réception vide plutôt que le résultat
de l'analyse.

Ce comportement est détecté dans `views.py` par la fonction
`_is_async_response()` qui recherche les motifs
`"workflow was started"`, `"execution started"` ou `"accepted"`
dans la réponse :

```python
_ASYNC_PATTERNS = re.compile(
    r"workflow was started|execution started|accepted",
    re.IGNORECASE,
)
```

### Résolution

Modification du paramètre **Response Mode** du nœud Webhook :

| Avant | Après |
|---|---|
| `Immediately` | `Using Respond to Webhook Node` |

Ce mode force n8n à maintenir la connexion HTTP ouverte jusqu'à ce qu'un
nœud **Respond to Webhook** explicite soit atteint en fin de pipeline.
Django reçoit alors la réponse complète des agents.

En complément, la constante `REQUEST_TIMEOUT` dans `views.py` a été portée
à **300 secondes** pour absorber la latence du cold-start d'Ollama
(chargement initial du modèle en mémoire : 3 à 5 minutes) :

```python
REQUEST_TIMEOUT = 300  # Ollama cold-start ≈ 4-5 min
```

---

## Défi 2 — Erreur de Mapping des Variables

### Symptôme

Le nœud **AI Agent** principal recevait un corps de requête vide ou
retournait l'erreur `"No prompt specified"` visible dans les logs n8n
(`n8nEventLog.log`) :

```
Error: No prompt specified
Node: AI Agent
```

L'analyse était alors interrompue dès le premier agent.

### Cause Racine

Un conflit de nommage entre les deux systèmes :

| Système | Nom de la variable | Valeur |
|---|---|---|
| Django `views.py` | `source_code` | Code Java soumis |
| Expression n8n (ancienne) | `{{ $json.code }}` | **Champ inexistant** |

Le payload envoyé par Django était correctement structuré :

```python
payload = {
    "student_id" : student_id,
    "language"   : "java",
    "source_code": original_code,  # ← clé réelle
}
```

Mais le workflow n8n référençait `$json.code` (clé absente),
produisant une valeur `undefined` transmise au LLM comme prompt vide.

### Résolution

Alignement de l'expression n8n sur le nom de clé effectif :

```javascript
// Avant (incorrect)
{{ $json.code }}

// Après (correct)
{{ $json.source_code }}
```

Cette correction a été appliquée dans le **System Message** et dans le
champ **User Message** de chaque nœud AI Agent du workflow.
Un test de validation a été effectué via l'onglet **Input** de chaque
nœud en mode Test pour confirmer la présence de `source_code`
dans le payload entrant.

---

## Défi 3 — Saturation des Ressources GPU/CPU (Ollama)

### Symptôme

Lors de l'exécution simultanée des trois agents IA (AI Agent, AI Agent1,
AI Agent2), le service Ollama retournait des erreurs intermittentes :

```
Error: model is already loaded
Error: context length exceeded
Ollama process killed (OOM)
```

Les agents produisaient des réponses partielles ou ne répondaient pas,
rendant les résultats non reproductibles.

### Cause Racine

L'architecture initiale du workflow n8n lançait les trois agents en
**parallèle** (branches indépendantes). Or, Ollama exécute un seul
modèle LLM à la fois en mémoire. Trois inférences simultanées
entraînaient :

1. Des **conflits d'accès** au modèle chargé en VRAM/RAM.
2. Un **débordement mémoire** (OOM — Out Of Memory) sur les machines
   sans GPU dédié.
3. Une **dégradation de la qualité** des réponses par interruption
   du contexte d'inférence.

### Résolution

Refactoring du workflow n8n : passage d'une architecture
**parallèle** à une architecture **séquentielle (en série)** :

```
Avant :          Webhook ─┬─ AI Agent  ─┐
(parallèle)               ├─ AI Agent1 ─┤─ Respond
                          └─ AI Agent2 ─┘

Après :          Webhook ── AI Agent ── AI Agent1 ── AI Agent2 ── Respond
(séquentiel)
```

Chaque agent attend la fin du précédent avant de démarrer son inférence.
Cette approche garantit qu'Ollama ne traite jamais plus d'une requête
à la fois, éliminant les conflits mémoire. La latence totale augmente
légèrement mais la **fiabilité** passe de ~60 % à ~100 % de succès.

---

## Défi 4 — Invalidité JSON due aux Caractères Spéciaux du Code Source

### Symptôme

Lorsqu'un étudiant soumettait du code Java contenant des guillemets
doubles ou des antislashs, le nœud **Respond to Webhook** générait
une exception et Django recevait une erreur HTTP 500 :

```python
except (json.JSONDecodeError, ValueError):
    error = "La réponse de n8n n'est pas un JSON valide."
```

Exemple de code Java déclenchant le bug :

```java
String message = "Erreur : \"valeur\" inattendue\nLigne 2";
```

### Cause Racine

Le nœud **Respond to Webhook** était configuré en mode **Raw JSON**,
dans lequel les valeurs des expressions sont interpolées
**textuellement** dans la chaîne JSON :

```json
{
  "corrected_code": "{{ $node['AI Agent1'].json.output }}"
}
```

Si `output` contient un `"`, le JSON produit devient :

```json
{ "corrected_code": "public class X { String s = "hello"; }" }
```

→ JSON syntaxiquement invalide (guillemets non échappés).

### Résolution

Remplacement du mode **Raw JSON** par le mode **Using Fields Below**
dans le nœud Respond to Webhook. Dans ce mode, n8n sérialise chaque
valeur indépendamment via son moteur JavaScript interne, appliquant
automatiquement l'échappement JSON (`"` → `\"`, `\n` → `\\n`, etc.) :

| Champ n8n | Expression |
|---|---|
| `corrected_code` | `{{ $node['AI Agent1'].json.output }}` |
| `mentor_feedback` | `{{ $node['AI Agent2'].json.output }}` |

Côté Django, `_normalize_response()` a été mise à jour pour lire
ces deux clés directement, sans regex, lorsqu'elles sont présentes
(Format A) :

```python
corrected_code  = str(raw.get("corrected_code")  or "").strip()
mentor_feedback = str(raw.get("mentor_feedback") or "").strip()
```

Le `str(...).strip()` protège contre les valeurs `null` ou `None`
que n8n peut envoyer si un agent échoue silencieusement.

---

## Défi 5 — Gestion des Dépendances du Projet

### Symptôme

L'environnement de développement ne listait que deux dépendances dans
`requirements.txt` (`django>=5.0`, `requests>=2.31`), sans documenter
les dépendances d'infrastructure (Qdrant, Ollama, LangChain) ni les
outils de qualité de code. Reproduire l'environnement sur une nouvelle
machine était manuel et sujet à erreurs de version.

### Cause Racine

Absence d'un fichier de configuration centralisé couvrant :
- les métadonnées du projet (auteurs, version, description),
- les dépendances Python complètes avec contraintes de version,
- les dépendances d'infrastructure hors-Python (n8n, Ollama, Qdrant),
- la configuration des outils de développement (linter, formateur, tests).

### Résolution

Création d'un fichier `pyproject.toml` conforme au standard
**PEP 517/518** à la racine du projet, structuré en quatre sections :

```toml
[project]
name    = "mentor-cleancode-sma"
version = "1.0.0"
dependencies = [
  "django>=5.0,<6.0",
  "requests>=2.31",
  "qdrant-client>=1.9",
  "ollama>=0.2",
  "sentence-transformers>=3.0",
  "pypdf>=4.0",
  "langchain>=0.2",
  ...
]

[project.optional-dependencies]
dev = ["pytest>=8.0", "black>=24.0", "ruff>=0.4", "mypy>=1.10"]

[tool.pytest.ini_options]
DJANGO_SETTINGS_MODULE = "mentor_cleancode.settings"

[tool.ruff]
line-length = 100
```

Les dépendances d'infrastructure non-Python (n8n, Ollama, Qdrant)
sont documentées en commentaires avec leurs commandes d'installation
respectives, assurant une reproductibilité complète de l'environnement.

---

## Conclusion — Compétences Acquises

Ce projet a permis de développer et de consolider des compétences
transversales à plusieurs niveaux :

### Orchestration de flux multi-agents

La résolution du défi de désynchronisation du webhook et de la
saturation GPU a imposé une compréhension fine du **cycle de vie
d'un workflow n8n** : propagation des données entre nœuds, modes
de réponse synchrone vs asynchrone, et dépendances d'exécution.
L'architecture séquentielle adoptée reflète un pattern essentiel
en ingénierie des systèmes distribués : **ne jamais supposer
la disponibilité concurrente d'une ressource partagée**.

### Gestion d'un LLM local (Ollama)

Intégrer Ollama dans un pipeline de production a mis en évidence
les contraintes spécifiques des LLM locaux : latence de cold-start,
gestion de la mémoire VRAM, et sensibilité au format du prompt.
La calibration empirique du timeout (300 s) et le passage en mode
séquentiel sont des décisions d'ingénierie issues directement de
l'observation des comportements réels du système.

### Robustesse et gestion des erreurs

La mise en place d'un bloc `try/except` à cinq branches dans
`views.py` et l'implémentation des deux formats de réponse
(Format A direct / Format B regex fallback) dans
`_normalize_response()` illustrent le principe de
**défense en profondeur** : chaque couche du système anticipe
les défaillances des couches adjacentes.

### Interopérabilité Python ↔ JavaScript

Le défi du mapping de variables et celui du formatage JSON ont
révélé l'importance de la **cohérence des contrats de données**
entre systèmes hétérogènes. Nommer explicitement les champs,
valider les entrées aux frontières du système, et documenter
les formats d'échange sont des pratiques désormais intégrées
à notre démarche de développement.

---

*Document rédigé par Douaa Soualhine & Douae Malak — EMSI, 2025–2026*
