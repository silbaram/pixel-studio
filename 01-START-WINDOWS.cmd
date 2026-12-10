@echo off
setlocal
cd /d "%~dp0"
set "studioNode=node"
if exist "%~dp0runtime\node.exe" (
 set "studioNode=%~dp0runtime\node.exe"
) else (
 where node >nul 2>nul
 if errorlevel 1 (
  echo Use the Windows x64 portable ZIP or install Node.js 20 or later from https://nodejs.org/
  pause
  exit /b 1
 )
)
set "studioMode="
if /i "%~1"=="--recover" set "studioMode=--recover"
"%studioNode%" tools/start.cjs --open %studioMode%
if errorlevel 1 (
 pause
 exit /b 1
)
