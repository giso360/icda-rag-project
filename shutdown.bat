@echo off
rem Stop the ICDA stack and WIPE its volumes. Runs shutdown.ps1 (no execution-policy change needed).
rem Options are passed through: -Yes  -NoSave  -ExportOnly   (see shutdown.ps1)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0shutdown.ps1" %*
set "RC=%ERRORLEVEL%"
if "%RC%"=="0" (echo.& echo Finished.) else (echo.& echo shutdown.ps1 exited with code %RC%.)
rem Keep the window open only when started by double-click (Explorer passes the full quoted path).
echo %cmdcmdline% | find /i """%~f0""" >nul && pause
exit /b %RC%
