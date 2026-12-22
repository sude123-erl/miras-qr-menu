@echo off
title MIRAS QR Menu Sunucusu
cd /d "%~dp0"
start /b cmd /c "timeout /t 1 /nobreak >nul & start http://localhost:8080/"
node server.js
pause
