@echo off
chcp 1251 >nul
setlocal
call "%~dp0_settings.bat"

set "CF_DIR=%BACKUP_DIR%\cf"

if not exist "%CF_DIR%" mkdir "%CF_DIR%"
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmm"') do set "TS=%%i"

set "CF_FILE=%CF_DIR%\1Cv8_%TS%.cf"
set "LOG_FILE=%LOG_DIR%\07_dump_cf.log"

echo.
echo Save configuration to CF...
echo Base: %BASE_DIR%
echo File: %CF_FILE%
echo Log:  %LOG_FILE%
echo.

if not exist "%V8_EXE%" (
    echo ERROR: 1C executable not found:
    echo %V8_EXE%
    exit /b 1
)

if not exist "%BASE_DIR%" (
    echo ERROR: file database folder not found:
    echo %BASE_DIR%
    exit /b 1
)

del "%LOG_FILE%" 2>nul

"%V8_EXE%" DESIGNER /F"%BASE_DIR%" /N"%IB_USER%" /P"%IB_PASSWORD%" /DisableStartupMessages /DumpCfg "%CF_FILE%" /Out "%LOG_FILE%" -NoTruncate

set "ERR=%ERRORLEVEL%"

echo.
echo Finished with ERRORLEVEL=%ERR%
echo CF file:
echo %CF_FILE%
echo.
echo Log:
echo %LOG_FILE%
echo.

exit /b %ERR%
