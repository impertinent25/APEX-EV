@echo off
setlocal
set "HTML_FILE=%~dp0PokerCoach-MTT.html"

if not exist "%HTML_FILE%" (
  echo Arquivo PokerCoach-MTT.html nao encontrado na mesma pasta!
  pause
  exit /b 1
)

set "FILE_URL=file:///%HTML_FILE:\=/%"

:: Tenta abrir em modo janela dedicada (sem barra de endereco) no Edge ou Chrome
where msedge >nul 2>&1
if %errorlevel%==0 (
  start "" msedge --app="%FILE_URL%" --window-size=1280,860
  exit /b 0
)

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%FILE_URL%" --window-size=1280,860
  exit /b 0
)

if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%FILE_URL%" --window-size=1280,860
  exit /b 0
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%FILE_URL%" --window-size=1280,860
  exit /b 0
)

if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app="%FILE_URL%" --window-size=1280,860
  exit /b 0
)

:: Fallback: abre no navegador padrao
start "" "%HTML_FILE%"
exit /b 0
