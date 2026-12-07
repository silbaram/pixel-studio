@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js 20 or later is required. Install from https://nodejs.org/
 pause
 exit /b 1
)
set PORT=4181
node tools/serve.mjs --open
pause
