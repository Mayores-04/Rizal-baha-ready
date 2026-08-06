@echo off
setlocal
cd /d "%~dp0"
echo.
echo Starting BahaReady at http://localhost:5500
echo Keep this window open while using the website.
echo Press Ctrl+C to stop the server.
echo.
python -m http.server 5500
if errorlevel 1 (
  echo.
  echo Python could not start the server. Open the folder in VS Code and use Live Server instead.
  pause
)
