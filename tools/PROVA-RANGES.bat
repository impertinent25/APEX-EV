@echo off
cd /d "%~dp0.."
node tools\prova_progressao.mjs
exit /b %ERRORLEVEL%