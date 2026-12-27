@echo off
chcp 65001 >nul
echo USB baglantisi icin Google Platform Tools (adb) kuruluyor...
winget install --id Google.PlatformTools -e --source winget
echo.
echo Bitti. Tablet Deck aciksa birkac saniye icinde algilar.
pause
