@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem Calisan Tablet Deck'i kapatir, guncel surumu penceresiz baslatir.
call "%~dp0durdur.cmd"
start "" "%~dp0helper\TabletDeck.exe"
echo Tablet Deck yeniden baslatildi. Tabletteki sayfayi yenileyin.
timeout /t 5 >nul
