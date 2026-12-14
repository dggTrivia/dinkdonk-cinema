@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Start-Cinema.ps1" %*
set "cinemaExit=%errorlevel%"
if not "%cinemaExit%"=="0" pause
exit /b %cinemaExit%
