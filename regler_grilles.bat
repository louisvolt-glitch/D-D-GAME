@echo off
REM Ouvre l outil de reglage des grilles de combat dans le navigateur
cd /d "%~dp0"
start "" http://localhost:8765/outils/grilles.html
python -m http.server 8765
