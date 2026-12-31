@echo off
setlocal
pushd "%~dp0" || exit /b 1
python -c "import sys; sys.exit(sys.version_info < (3,11))" >nul 2>&1
if not errorlevel 1 goto python
py -3 -c "import sys; sys.exit(sys.version_info < (3,11))" >nul 2>&1
if not errorlevel 1 goto launcher
echo Python 3.11 or newer is required for Music Sync.
set "result=1"
goto done
:launcher
py -3 -B music-sync\sync.py --interactive %*
goto result
:python
python -B music-sync\sync.py --interactive %*
:result
set "result=%errorlevel%"
:done
popd
pause
exit /b %result%
