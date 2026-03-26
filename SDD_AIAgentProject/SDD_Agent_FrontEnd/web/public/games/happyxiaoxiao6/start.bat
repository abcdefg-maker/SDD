@echo off
REM Happy Match - Windows Launch Script

echo Starting game server...
echo Please visit in your browser: http://localhost:8081
echo Press Ctrl+C to stop the server
echo.

cd /d "%~dp0"
python -m http.server 8081
pause
