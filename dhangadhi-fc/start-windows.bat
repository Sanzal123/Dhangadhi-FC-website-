@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 LTS from https://nodejs.org first & pause & exit /b)
if not exist node_modules call npm install
call npm run build || (pause & exit /b)
call npm start
pause
