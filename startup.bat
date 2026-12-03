@echo off
rem Start the ICDA stack. Double-click or run from cmd.exe; it runs startup.ps1 (no execution-policy change needed).
rem See startup.ps1 for what it does.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0startup.ps1" %*
set "RC=%ERRORLEVEL%"
if "%RC%"=="0" (echo.& echo Finished.) else (echo.& echo startup.ps1 exited with code %RC%.)
rem Keep the window open only when started by double-click (Explorer passes the full quoted path).
echo %cmdcmdline% | find /i """%~f0""" >nul && pause
exit /b %RC%
