@echo off
title Berzerk - Localhost
cd /d "%~dp0"

echo.
echo  ==============================
echo   BERZERK - Servidor Local
echo  ==============================
echo.

:: Verifica se node_modules existe
if not exist "node_modules\" (
    echo [1/2] Instalando dependencias...
    call npm install --legacy-peer-deps
    if errorlevel 1 (
        echo.
        echo ERRO: Falha ao instalar dependencias.
        pause
        exit /b 1
    )
    echo.
)

:: Inicia o servidor dev
echo [2/2] Iniciando servidor...
echo.
echo  Site vai abrir em: http://localhost:3000
echo  Pressione Ctrl+C para parar.
echo.

call npm run dev

pause
