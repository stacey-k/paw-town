@echo off
title Paw Town
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Paw Town needs Node.js, which is free.
  echo  Install the LTS version from https://nodejs.org then run this again.
  echo.
  pause
  exit /b
)
start "" http://localhost:8080
node server.js
pause
