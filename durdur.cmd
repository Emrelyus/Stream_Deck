@echo off
chcp 65001 >nul
rem Arka planda calisan Tablet Deck'i kapatir.
powershell -NoProfile -Command "$c=Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if($c -and (Get-Process -Id $c.OwningProcess).ProcessName -eq 'node'){Stop-Process -Id $c.OwningProcess; 'Tablet Deck kapatildi.'}else{'Tablet Deck calismiyor.'}"
timeout /t 3 >nul
