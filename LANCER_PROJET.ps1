# ============================================================
#  MENTOR CLEAN CODE — Script de lancement (PowerShell)
#  Utilisez ce script si le .bat ne fonctionne pas.
#  Execution : clic droit > "Executer avec PowerShell"
# ============================================================

$ProjectRoot  = "C:\Users\douae\projet_SMA"
$DjangoDir    = "$ProjectRoot\django_frontend"
$VenvPython   = "$DjangoDir\venv\Scripts\python.exe"
$ComposeFile  = "$ProjectRoot\docker-compose.yml"
$OllamaPort   = 11434
$N8nPort      = 5678
$DjangoPort   = 8000

function Write-Step($num, $total, $msg) {
    Write-Host ""
    Write-Host "[$num/$total] $msg" -ForegroundColor Cyan
}

function Write-OK($msg)    { Write-Host "      $msg" -ForegroundColor Green }
function Write-Warn($msg)  { Write-Host "  [!] $msg" -ForegroundColor Yellow }
function Write-Fail($msg)  { Write-Host "  [X] $msg" -ForegroundColor Red }

function Test-Port($port) {
    try {
        $tcp = New-Object System.Net.Sockets.TcpClient
        $result = $tcp.BeginConnect("localhost", $port, $null, $null)
        $wait = $result.AsyncWaitHandle.WaitOne(2000)
        $tcp.Close()
        return $wait
    } catch { return $false }
}

Clear-Host
Write-Host ""
Write-Host "  =====================================================" -ForegroundColor Magenta
Write-Host "   MENTOR CLEAN CODE  |  Systeme Multi-Agents" -ForegroundColor White
Write-Host "   Lancement de l'infrastructure..." -ForegroundColor White
Write-Host "  =====================================================" -ForegroundColor Magenta
Write-Host ""


# ── ETAPE 1 : Docker ──────────────────────────────────────────────────────────
Write-Step 1 4 "Verification de Docker Desktop..."

$dockerInfo = docker info 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Fail "Docker Desktop n'est pas demarre."
    Write-Host "  Ouvrez Docker Desktop, attendez le demarrage complet, puis relancez." -ForegroundColor Yellow
    Read-Host "`n  Appuyez sur Entree pour quitter"
    exit 1
}
Write-OK "Docker est actif."


# ── ETAPE 2 : Containers n8n + Qdrant ─────────────────────────────────────────
Write-Step 2 4 "Verification / demarrage des containers (n8n + Qdrant)..."

$running = docker ps --format "{{.Names}}" 2>&1
$n8nOk    = $running -match "sma_n8n"
$qdrantOk = $running -match "sma_qdrant"

if ($n8nOk -and $qdrantOk) {
    Write-OK "n8n et Qdrant sont deja en cours d'execution."
} else {
    Write-Host "      Lancement via Docker Compose..." -ForegroundColor Yellow
    Push-Location $ProjectRoot
    docker compose -f $ComposeFile up -d
    if ($LASTEXITCODE -ne 0) {
        Write-Fail "Echec de docker compose up."
        Read-Host "`n  Appuyez sur Entree pour quitter"
        exit 1
    }
    Pop-Location
    Write-Host "      Attente initialisation (5s)..." -ForegroundColor Yellow
    Start-Sleep 5
    Write-OK "Containers lances."
}


# ── ETAPE 3 : Ollama ──────────────────────────────────────────────────────────
Write-Step 3 4 "Verification d'Ollama (port $OllamaPort)..."

if (Test-Port $OllamaPort) {
    Write-OK "Ollama repond sur le port $OllamaPort."
} else {
    Write-Host "      Ollama ne repond pas. Tentative de demarrage..." -ForegroundColor Yellow
    Start-Process "ollama" -ArgumentList "serve" -WindowStyle Hidden -ErrorAction SilentlyContinue
    Start-Sleep 5
    if (Test-Port $OllamaPort) {
        Write-OK "Ollama demarre avec succes."
    } else {
        Write-Warn "Ollama inaccessible sur le port $OllamaPort."
        Write-Host "      Lancez 'ollama serve' manuellement si l'analyse IA est requise." -ForegroundColor Yellow
    }
}


# ── ETAPE 4 : Django ──────────────────────────────────────────────────────────
Write-Step 4 4 "Demarrage du serveur Django (port $DjangoPort)..."

if (-not (Test-Path $VenvPython)) {
    Write-Fail "Environnement virtuel introuvable : $VenvPython"
    Write-Host "  Creez-le : python -m venv `"$DjangoDir\venv`"" -ForegroundColor Yellow
    Read-Host "`n  Appuyez sur Entree pour quitter"
    exit 1
}

$djangoArgs = "/k `"`"$VenvPython`" `"$DjangoDir\manage.py`" runserver $DjangoPort`""
Start-Process "cmd.exe" -ArgumentList $djangoArgs -WorkingDirectory $DjangoDir `
              -WindowStyle Normal

Start-Sleep 3


# ── Recapitulatif ─────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "  =====================================================" -ForegroundColor Magenta
Write-Host "   TOUS LES SERVICES SONT LANCES" -ForegroundColor Green
Write-Host "  =====================================================" -ForegroundColor Magenta
Write-Host ""
Write-Host "   Interface web   : " -NoNewline; Write-Host "http://localhost:$DjangoPort"   -ForegroundColor Cyan
Write-Host "   n8n             : " -NoNewline; Write-Host "http://localhost:$N8nPort"       -ForegroundColor Cyan
Write-Host "   Qdrant UI       : " -NoNewline; Write-Host "http://localhost:6333/dashboard" -ForegroundColor Cyan
Write-Host "   Ollama          : " -NoNewline; Write-Host "http://localhost:$OllamaPort"    -ForegroundColor Cyan
Write-Host ""

$open = Read-Host "  Appuyez sur Entree pour ouvrir l'application dans le navigateur"
Start-Process "http://localhost:$DjangoPort"
