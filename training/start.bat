@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1
if not exist umgebung\Scripts\python.exe (
  py -3 -m venv umgebung 2>nul || python -m venv umgebung
)
if not exist umgebung\Scripts\python.exe (
  echo Python fehlt. Bitte von https://www.python.org installieren und dabei "Add python.exe to PATH" ankreuzen.
  pause
  exit /b 1
)
umgebung\Scripts\python.exe cantoro.py %*
pause
