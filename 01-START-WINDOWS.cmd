@echo off
cd /d "%~dp0studio-v05"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js 22 LTS or later is required. Install from https://nodejs.org/
 pause
 exit /b 1
)
set PORT=4181
node tools/serve.mjs --open
pause
