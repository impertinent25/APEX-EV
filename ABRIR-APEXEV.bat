@echo off
title ApexEV — GTO / Poker EV
cd /d "%~dp0"
set PORT=4373
echo ApexEV em http://127.0.0.1:%PORT%  (porta 4173 = ASTROFUN web)
start "ApexEV server :%PORT%" cmd /c "set PORT=%PORT%&& node server.mjs"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:%PORT%/"
exit /b 0