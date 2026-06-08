@echo off
chcp 1251 >nul
setlocal
call "%~dp0_settings.bat"

echo.
echo PROJECT_DIR=%PROJECT_DIR%
echo BASE_DIR=%BASE_DIR%
echo V8_EXE=%V8_EXE%
echo.

if not exist "%V8_EXE%" (
    echo ERROR: 1C executable not found:
    echo %V8_EXE%
    exit /b 1
)

start "" "%V8_EXE%" ENTERPRISE /F"%BASE_DIR%" /N"%IB_USER%" /P"%IB_PASSWORD%"
set "ERR=%ERRORLEVEL%"
exit /b %ERR%
