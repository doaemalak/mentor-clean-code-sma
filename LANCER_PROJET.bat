@echo off
TITLE Mentor Clean Code - Launcher SMA
:: Configuration des chemins
SET "ROOT_PATH=%~dp0"
SET "DJANGO_PATH=%~dp0django_frontend"

echo =====================================================
echo    LANCEMENT DU SYSTEME MULTI-AGENTS
echo =====================================================

:: [1] Docker - On essaie de dmarrer les containers existants
echo [1/3] Verification Docker...
docker start qdrant n8n 2>nul

:: [2] Python & venv
echo [2/3] Activation de l'environnement virtuel...
cd /d "%DJANGO_PATH%"
if exist "venv\Scripts\activate.bat" (
    call venv\Scripts\activate.bat
) else (
    echo [ERREUR] venv introuvable dans %DJANGO_PATH%
    pause
    exit
)

:: [3] Django
echo [3/3] Demarrage de Django...
start http://localhost:8000
python manage.py runserver