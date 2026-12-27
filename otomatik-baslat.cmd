@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem Tablet Deck'i Windows oturumu acilinca penceresiz baslatir. Kaldirmak icin: otomatik-baslat.cmd kaldir
set "LNK=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Tablet Deck.lnk"
if /i "%~1"=="kaldir" (del "%LNK%" 2>nul & echo Otomatik baslatma kaldirildi. & exit /b 0)
"%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /out:helper\TabletDeck.exe helper\Launcher.cs || exit /b 1
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:LNK); $s.TargetPath='%~dp0helper\TabletDeck.exe'; $s.WorkingDirectory='%~dp0'; $s.Save()"
if exist "%LNK%" (echo Tamam: Tablet Deck artik Windows ile birlikte baslayacak.) else (echo Kisayol olusturulamadi. & exit /b 1)
