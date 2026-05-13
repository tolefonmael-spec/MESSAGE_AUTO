@echo off
title SMS Gateway — Compilation en .exe
echo.
echo  ================================================
echo   SMS Gateway — Creation du .exe
echo  ================================================
echo.

:: Vérifier que Node.js est installé
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Node.js n'est pas installe !
    echo Telecharge-le sur https://nodejs.org puis relance ce script.
    pause
    exit /b 1
)

echo [1/4] Node.js detecte : OK
echo.

:: Installer les dépendances
echo [2/4] Installation des dependances...
call npm install express cors uuid
if errorlevel 1 (
    echo [ERREUR] npm install a echoue.
    pause
    exit /b 1
)
echo.

:: Installer pkg
echo [3/4] Installation de pkg (compilateur)...
call npm install -g pkg
if errorlevel 1 (
    echo [ERREUR] Installation de pkg echouee.
    pause
    exit /b 1
)
echo.

:: Compiler le .exe
echo [4/4] Compilation en .exe (peut prendre 1-2 minutes)...
call pkg server.js --targets node18-win-x64 --assets index.html --output sms-gateway.exe
if errorlevel 1 (
    echo [ERREUR] La compilation a echoue.
    pause
    exit /b 1
)

echo.
echo  ================================================
echo   SUCCES ! sms-gateway.exe cree dans ce dossier
echo   Double-clique dessus pour lancer le serveur.
echo  ================================================
echo.
pause
