@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 22 or later.
 pause
 exit /b 1
)
set PORT=3030
echo Keep this window open during the event.
node server.mjs --open
pause
