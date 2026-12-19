@echo off
cd /d "%~dp0"
start "" /B python app.py
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:5500/index.html
