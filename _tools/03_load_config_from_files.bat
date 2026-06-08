@echo off
chcp 1251 >nul
setlocal
call "%~dp0_settings.bat"

echo.
echo ============================================================
echo DANGER: FULL LOAD CONFIGURATION FROM FILES.
echo Run this script only after a separate explicit approval.
echo This operation may overwrite configuration metadata in Designer.
echo ============================================================
echo.

if not exist "%CONFIG_FILES_DIR%\Configuration.xml" (
    echo WARNING: Configuration.xml not found in:
    echo %CONFIG_FILES_DIR%
    echo.
)

if not exist "%V8_EXE%" (
    echo ERROR: 1C executable not found:
    echo %V8_EXE%
    exit /b 1
)

if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

echo Load config from files...
echo Source: %CONFIG_FILES_DIR%
echo Log: %LOG_DIR%\03_load_config_from_files.log
echo.

"%V8_EXE%" DESIGNER /F"%BASE_DIR%" /N"%IB_USER%" /P"%IB_PASSWORD%" /DisableStartupMessages /LoadConfigFromFiles "%CONFIG_FILES_DIR%" -Format Hierarchical /Out "%LOG_DIR%\03_load_config_from_files.log" -NoTruncate

set "ERR=%ERRORLEVEL%"
echo.
echo Finished with ERRORLEVEL=%ERR%
echo See log: %LOG_DIR%\03_load_config_from_files.log
exit /b %ERR%
