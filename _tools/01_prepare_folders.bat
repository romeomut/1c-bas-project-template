@echo off
chcp 1251 >nul
setlocal
call "%~dp0_settings.bat"

set "ERR=0"

echo.
echo PROJECT_DIR=%PROJECT_DIR%
echo BASE_DIR=%BASE_DIR%
echo V8_EXE=%V8_EXE%
echo.

if not exist "%PROJECT_DIR%" mkdir "%PROJECT_DIR%"
if not exist "%PROJECT_DIR%\src" mkdir "%PROJECT_DIR%\src"
if not exist "%CONFIG_FILES_DIR%" mkdir "%CONFIG_FILES_DIR%"
if not exist "%WORK_DIR%" mkdir "%WORK_DIR%"
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"
if not exist "%BACKUP_DIR%\cf" mkdir "%BACKUP_DIR%\cf"
if not exist "%REPORTS_DIR%" mkdir "%REPORTS_DIR%"

if not exist "%BASE_DIR%" (
    echo ERROR: 1C file database folder not found:
    echo %BASE_DIR%
    set "ERR=1"
)

if not exist "%BASE_DIR%\1Cv8.1CD" (
    echo ERROR: 1C file database not found:
    echo %BASE_DIR%\1Cv8.1CD
    set "ERR=1"
)

if not exist "%V8_EXE%" (
    echo ERROR: 1C executable not found:
    echo %V8_EXE%
    set "ERR=1"
)

echo.
if "%ERR%"=="0" (
    echo OK: folders prepared.
) else (
    echo Finished with errors.
)
echo Finished with ERRORLEVEL=%ERR%
exit /b %ERR%
