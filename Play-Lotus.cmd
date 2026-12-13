@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 22 or newer.
  pause
  exit /b 1
)
set "FILM_PORT=19583"
set "STORY_KEY="
set "VIDEO_KEY="
set "ACCESS="
set "NODE_ENV=development"
set "FILM_DATA=%~dp0runtime\offline"
echo Open http://127.0.0.1:19583/?film=six
echo Press Ctrl+C or close this window to end the local game.
start "" "http://127.0.0.1:19583/?film=six"
node server.mjs
