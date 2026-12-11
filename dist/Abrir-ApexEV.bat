@echo off
setlocal
set "HTML_FILE=%~dp0ApexEV.html"

if not exist "%HTML_FILE%" (
  echo Arquivo ApexEV.html nao encontrado. Rode: npm run build:portable
  pause
  exit /b 1
)

set "FILE_URL=file:///%HTML_FILE:\=/%"

where msedge >nul 2>&1
if %errorlevel%==0 (
  start "" msedge --app="%FILE_URL%" --window-size=1280,860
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

start "" "%HTML_FILE%"
exit /b 0