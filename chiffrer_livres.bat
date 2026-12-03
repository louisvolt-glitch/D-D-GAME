@echo off
rem Chiffre les livres du dossier livres\ (prives) pour que la TV les charge toute seule.
cd /d "%~dp0"
python -m pip install --quiet cryptography python-dotenv
python python\chiffrer_livres.py
pause
