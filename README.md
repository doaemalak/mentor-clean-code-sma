# Mentor Clean Code — Système Multi-Agents (SMA)

> Projet académique — Ingénierie IA · EMSI · 2025–2026  
> **Binôme :** Douaa Soualhine · Douae Malak

---

## Description

**Mentor Clean Code** est une plateforme pédagogique pilotée par un **Système Multi-Agents (SMA)** qui analyse automatiquement du code Java soumis par un étudiant et lui fournit un retour structuré, éducatif et bienveillant.

L'approche s'inspire de la **méthode socratique** : les agents ne donnent pas la solution toute faite, ils guident l'étudiant vers la compréhension des principes Clean Code (nommage, fonctions courtes, SRP, DRY, etc.).

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        ÉTUDIANT (Navigateur)                    │
│   Soumet : student_id + code Java                               │
└───────────────────────────┬─────────────────────────────────────┘
                            │  POST /
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│               Django — analyzer/views.py                        │
│   • Validation du formulaire                                    │
│   • Construction du payload JSON                                │
│   • Appel HTTP → Webhook n8n (timeout : 600 s)                  │
└───────────────────────────┬─────────────────────────────────────┘
                            │  POST JSON
                            │  { student_id, language, source_code }
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│               n8n — Workflow "Mentor Clean Code"                 │
│                                                                 │
│  ┌──────────┐    ┌──────────────────┐    ┌────────────────────┐ │
│  │ Webhook  │───▶│  Agent Clean     │───▶│  Agent Socratique  │ │
│  │(déclench)│    │  Coder           │    │  (feedback pédago) │ │
│  └──────────┘    └────────┬─────────┘    └─────────┬──────────┘ │
│                           │                        │            │
│                    ┌──────▼──────────────────┐     │            │
│                    │  Qdrant (RAG)           │     │            │
│                    │  clean-code.pdf indexé  │     │            │
│                    └──────┬──────────────────┘     │            │
│                           │                        │            │
│                    ┌──────▼────────────────────────▼──────────┐ │
│                    │  Agent Scoring (0–100 → A+ … F)          │ │
│                    └─────────────────────┬────────────────────┘ │
│                                          │                      │
│                          Ollama (inférence LLM locale)          │
└──────────────────────────────────────────┬──────────────────────┘
                            │  Réponse JSON
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│               Django — Normalisation de la réponse              │
│   • Extraction du bloc ```java``` → code corrigé                │
│   • Parsing du score "Score: X/100"                             │
│   • Mapping score → mention (A+, A, B, C, D, F)                │
└───────────────────────────┬─────────────────────────────────────┘
                            │  Rendu du template
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                        RÉSULTATS AFFICHÉS                       │
│   ✔ Score + mention  ✔ Code corrigé  ✔ Problèmes détectés      │
│   ✔ Feedback pédagogique  ✔ Points positifs                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## Technologies utilisées

| Technologie | Version | Rôle |
|---|---|---|
| **Python** | 3.10+ | Langage principal du backend |
| **Django** | 5.0+ | Framework web (vues, formulaires, templates) |
| **n8n** | latest | Orchestration du pipeline multi-agents |
| **Ollama** | latest | Inférence LLM en local (ex. `llama3`) |
| **Qdrant** | latest | Base vectorielle pour la recherche RAG |
| **Docker / Docker Compose** | — | Conteneurisation de Qdrant et n8n |
| **Tailwind CSS** | 4.x (CDN) | Interface utilisateur, thème sombre |
| **Highlight.js** | 11.9 (CDN) | Coloration syntaxique Java |
| **SQLite** | — | Base de données légère (Django + n8n) |

---

## Fonctionnalités principales

- **Soumission de code Java** via un formulaire web simple (identifiant étudiant + code source)
- **Pipeline d'analyse multi-agents** orchestré par n8n :
  - **Agent Clean Coder** — détecte les violations Clean Code et propose un code corrigé
  - **Agent Mentor Socratique** — génère un feedback pédagogique guidé (sans donner la solution directement)
  - **Agent Performance & Sécurité** — identifie les problèmes de performance et de sécurité
  - **Agent Scoring** — attribue un score sur 100 et une mention (A+ à F)
- **RAG (Retrieval-Augmented Generation)** sur le livre *Clean Code* de Robert C. Martin (indexé dans Qdrant)
- **Affichage structuré** : score, mention, code corrigé avec coloration syntaxique, liste de problèmes, points positifs, feedback textuel
- **Détection du mode asynchrone n8n** avec message d'aide à la configuration
- **Lancement en un clic** via les scripts `LANCER_PROJET.bat` / `LANCER_PROJET.ps1`

---

## Prérequis

- **Python** 3.10+
- **Docker** & **Docker Compose** (pour Qdrant et n8n)
- **Ollama** installé localement — [https://ollama.com](https://ollama.com)
- Un modèle Ollama téléchargé, ex. `llama3` :
  ```bash
  ollama pull llama3
  ```

---

## Installation et lancement

### 1. Cloner le dépôt

```bash
git clone https://github.com/<votre-utilisateur>/mentor-cleancode-sma.git
cd mentor-cleancode-sma
```

### 2. Démarrer Qdrant et n8n (Docker Compose)

```bash
docker compose up -d
```

- Qdrant → `http://localhost:6333`
- n8n → `http://localhost:5678`

### 3. Installer les dépendances Python

```bash
cd django_frontend
python -m venv venv

# Windows
venv\Scripts\activate
# Linux / macOS
source venv/bin/activate

pip install -r requirements.txt
```

### 4. Appliquer les migrations Django

```bash
python manage.py migrate
```

### 5. Configurer le Webhook n8n

1. Ouvrir n8n → `http://localhost:5678` et importer / ouvrir le workflow **"Mentor Clean Code"**.
2. Dans le nœud **Webhook**, régler le **Response Mode** sur **"Last Node"** (et non "On Received").
3. Copier l'URL du webhook et la coller dans `django_frontend/analyzer/views.py` :
   ```python
   N8N_WEBHOOK_URL = "http://localhost:5678/webhook/<votre-id>"
   ```
4. **Activer** le workflow (toggle en haut à droite → Published).

### 6. Démarrer Ollama

```bash
ollama serve
```

### 7. Lancer le serveur Django

```bash
# Depuis django_frontend/
python manage.py runserver
```

L'application est accessible à l'adresse : **`http://localhost:8000`**

### Raccourci Windows (tout-en-un)

```powershell
# PowerShell
.\LANCER_PROJET.ps1

# ou CMD
LANCER_PROJET.bat
```

---

## Structure du projet

```
mentor-cleancode-sma/
├── django_frontend/
│   ├── analyzer/
│   │   ├── templates/
│   │   │   └── analyzer/index.html   # Interface utilisateur (Tailwind + Highlight.js)
│   │   ├── views.py                  # Logique principale + appel n8n + normalisation
│   │   ├── forms.py                  # Formulaire de soumission de code
│   │   ├── urls.py                   # Routage de l'app analyzer
│   │   └── static/                   # Assets statiques
│   ├── mentor_cleancode/
│   │   ├── settings.py               # Configuration Django
│   │   ├── urls.py                   # Routage racine
│   │   └── wsgi.py
│   ├── requirements.txt              # Dépendances Python
│   └── manage.py
├── documents/
│   └── clean-code.pdf                # Base de connaissances indexée dans Qdrant (RAG)
├── n8n_data/                         # Données de configuration n8n (workflows, DB)
├── qdrant_storage/                   # Données persistantes de Qdrant
├── submissions/                      # Soumissions étudiantes (optionnel)
├── docker-compose.yml                # Services Qdrant + n8n
├── LANCER_PROJET.bat                 # Script de démarrage Windows (CMD)
├── LANCER_PROJET.ps1                 # Script de démarrage Windows (PowerShell)
└── README.md
```

---

## Auteurs

| Nom | Établissement | Filière |
|---|---|---|
| **Douaa Soualhine** | EMSI | Ingénierie IA |
| **Douae Malak** | EMSI | Ingénierie IA |

---

*Projet académique — EMSI · 2025–2026*
