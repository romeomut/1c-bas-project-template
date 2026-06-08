@echo off
chcp 1251 >nul
setlocal
call "%~dp0_settings.bat"

echo.
echo PROJECT_DIR=%PROJECT_DIR%
echo BASE_DIR=%BASE_DIR%
echo V8_EXE=%V8_EXE%
echo.

if not exist "%BASE_DIR%" (
    echo ERROR: 1C file database folder not found:
    echo %BASE_DIR%
    exit /b 1
)

if not exist "%V8_EXE%" (
    echo ERROR: 1C executable not found:
    echo %V8_EXE%
    exit /b 1
)

if not exist "%CONFIG_FILES_DIR%" mkdir "%CONFIG_FILES_DIR%"
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

echo Dump config to files...
echo Target: %CONFIG_FILES_DIR%
echo Log: %LOG_DIR%\02_dump_config_to_files.log
echo.

"%V8_EXE%" DESIGNER /F"%BASE_DIR%" /N"%IB_USER%" /P"%IB_PASSWORD%" /DisableStartupMessages /DumpConfigToFiles "%CONFIG_FILES_DIR%" -Format Hierarchical /Out "%LOG_DIR%\02_dump_config_to_files.log" -NoTruncate

set "ERR=%ERRORLEVEL%"
echo.
echo Finished with ERRORLEVEL=%ERR%
echo See log: %LOG_DIR%\02_dump_config_to_files.log
exit /b %ERR%
