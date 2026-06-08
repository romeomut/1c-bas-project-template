@echo off
chcp 1251 >nul
setlocal
call "%~dp0_settings.bat"

echo.
echo ============================================================
echo DANGER: UPDATE DATABASE CONFIGURATION.
echo Run this script only after configuration load and separate approval.
echo This operation applies metadata changes to the database.
echo ============================================================
echo.

if not exist "%V8_EXE%" (
    echo ERROR: 1C executable not found:
    echo %V8_EXE%
    exit /b 1
)

if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

echo Update database configuration...
echo Log: %LOG_DIR%\04_update_db_config.log
echo.

"%V8_EXE%" DESIGNER /F"%BASE_DIR%" /N"%IB_USER%" /P"%IB_PASSWORD%" /DisableStartupMessages /UpdateDBCfg /Out "%LOG_DIR%\04_update_db_config.log" -NoTruncate

set "ERR=%ERRORLEVEL%"
echo.
echo Finished with ERRORLEVEL=%ERR%
echo See log: %LOG_DIR%\04_update_db_config.log
exit /b %ERR%
