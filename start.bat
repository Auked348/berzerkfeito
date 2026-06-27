@echo off
chcp 65001 >nul
title Berzerk - Dev Server

cd /d "%~dp0"

REM Porta fixada pelo @lovable.dev/vite-tanstack-config (sandbox Lovable)
set "PORT=8080"

echo.
echo ============================================
echo   Berzerk - Dev Server (Vite + TanStack)
echo ============================================
echo.

REM Verifica node
where node >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Node nao encontrado no PATH.
  echo Instale: https://nodejs.org/
  pause
  exit /b 1
)

REM Verifica bun (preferido) ou cai pra npm
where bun >nul 2>&1
if not errorlevel 1 (
  set "RUNNER=bun"
  set "INSTALL=bun install"
  set "DEV=bun run dev"
  goto :have_runner
)

set "RUNNER=npm"
set "INSTALL=npm install --legacy-peer-deps"
set "DEV=npm run dev"

:have_runner
echo [OK] Runner: %RUNNER%
echo.

REM Instala se nao tiver node_modules
if not exist "node_modules\" (
  echo [INFO] node_modules nao encontrado. Rodando %INSTALL%...
  call %INSTALL%
  if errorlevel 1 (
    echo [ERRO] Instalacao falhou.
    pause
    exit /b 1
  )
  echo.
)

REM Avisa se .env ausente
if not exist ".env" if not exist ".env.local" (
  echo [AVISO] Nenhum .env encontrado. As envs do gateway PIX (DUTTYFY_PIX_URL_ENCRYPTED)
  echo         precisam estar setadas para o checkout funcionar.
  echo.
)

echo [OK] Subindo Vite em http://localhost:%PORT%/
echo.
echo Rotas principais:
echo   http://localhost:%PORT%/
echo   http://localhost:%PORT%/checkout
echo   http://localhost:%PORT%/colecao/freaky-season
echo.
echo Webhook Duttyfy: http://localhost:%PORT%/api/webhook/duttyfy
echo.
echo Para parar: feche esta janela ou Ctrl+C.
echo ============================================
echo.

REM Abre o browser depois de 4s (em paralelo)
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:%PORT%/"

REM Sobe o Vite (bloqueia o .bat)
call %DEV%
