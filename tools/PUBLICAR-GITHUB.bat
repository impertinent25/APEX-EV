@echo off
title ApexEV — push GitHub APEX-EV
cd /d "%~dp0\.."

git remote get-url origin >nul 2>&1
if errorlevel 1 git remote add origin https://github.com/impertinent25/APEX-EV.git

git push -u origin main
if errorlevel 1 (
  echo.
  echo Se falhar com "hash algorithm", o repo no GitHub e SHA-256:
  echo   git init --object-format=sha256 -b main
  echo depois commit e push de novo.
  exit /b 1
)
echo OK — https://github.com/impertinent25/APEX-EV
exit /b 0