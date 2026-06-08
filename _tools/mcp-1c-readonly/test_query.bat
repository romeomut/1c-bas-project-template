@echo off
setlocal

cd /d "%~dp0"

echo Testing mcp-1c-readonly against shared settings.env...
echo.

node scripts\test-query.mjs

set "EXIT_CODE=%ERRORLEVEL%"
echo.
echo Finished with ERRORLEVEL=%EXIT_CODE%
exit /b %EXIT_CODE%
