@echo off
chcp 65001 >nul
title Tablet Deck
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js gerekli: https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install --no-audit --no-fund
node server.js --open
pause
