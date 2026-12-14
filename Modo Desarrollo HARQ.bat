@echo off
set ELECTRON_RUN_AS_NODE=
title HARQ — Modo Desarrollo (Hot Reload + Electron)
cd /d "%~dp0"
call npm run desktop:dev
