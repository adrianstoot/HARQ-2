@echo off
set ELECTRON_RUN_AS_NODE=
title HARQ — Historia de la Arquitectura (Escritorio)
cd /d "%~dp0"
if not exist "dist\index.html" (
    echo Compilando HARQ por primera vez...
    call npm run build
)
start "" ".\node_modules\electron\dist\electron.exe" "."
