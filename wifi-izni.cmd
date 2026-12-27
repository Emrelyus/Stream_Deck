@echo off
chcp 65001 >nul
net session >nul 2>nul || (powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs" & exit /b)
rem Yalnizca ayni yerel agdaki cihazlara, yalnizca 8765 portunu acar.
netsh advfirewall firewall delete rule name="Tablet Deck" >nul 2>nul
netsh advfirewall firewall add rule name="Tablet Deck" dir=in action=allow protocol=TCP localport=8765 remoteip=localsubnet profile=any
echo.
echo Kaldirmak icin: netsh advfirewall firewall delete rule name="Tablet Deck"
pause
