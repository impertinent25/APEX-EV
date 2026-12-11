@echo off
title ApexEV — publicar no GitHub
cd /d "%~dp0\.."
set GH="C:\Program Files\GitHub CLI\gh.exe"

if not exist %GH% (
  echo Instale GitHub CLI: winget install GitHub.cli
  exit /b 1
)

%GH% auth status >nul 2>&1
if errorlevel 1 (
  echo Faça login no GitHub uma vez:
  %GH% auth login -h github.com -p https -w
)

%GH% repo view impertinent25/ApexEV-poker >nul 2>&1
if errorlevel 1 (
  echo Criando repositorio privado impertinent25/ApexEV-poker ...
  %GH% repo create impertinent25/ApexEV-poker --private --description "ApexEV MTT coach" --source . --remote origin --push
) else (
  git push -u origin main
)

if errorlevel 1 exit /b 1
echo OK — https://github.com/impertinent25/ApexEV-poker
exit /b 0