@echo off
title SMS Gateway — Serveur
echo.
echo  ================================
echo   SMS Gateway - Demarrage...
echo  ================================
echo.
start "" "%~dp0sms-gateway.exe"
timeout /t 2 >nul
start "" "%~dp0index.html"
echo  Serveur demarre !
echo  Le navigateur va s'ouvrir...
echo.
echo  Ne fermez pas cette fenetre.
echo  Pour arreter : fermez cette fenetre.
echo.
pause
