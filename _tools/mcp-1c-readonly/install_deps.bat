@echo off
setlocal

cd /d "%~dp0"

echo Installing mcp-1c-readonly dependencies...
echo Directory: %CD%
echo.

npm ci

set "EXIT_CODE=%ERRORLEVEL%"
echo.
echo Finished with ERRORLEVEL=%EXIT_CODE%
exit /b %EXIT_CODE%
