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

echo Diagnostics...
echo.

echo Checking project folder:
if exist "%PROJECT_DIR%" (
    echo OK: %PROJECT_DIR%
) else (
    echo ERROR: not found: %PROJECT_DIR%
    set "ERR=1"
)

echo.
echo Checking base folder:
if exist "%BASE_DIR%" (
    echo OK: %BASE_DIR%
) else (
    echo ERROR: not found: %BASE_DIR%
    set "ERR=1"
)

echo.
echo Checking base file:
if exist "%BASE_DIR%\1Cv8.1CD" (
    echo OK: %BASE_DIR%\1Cv8.1CD
) else (
    echo ERROR: not found: %BASE_DIR%\1Cv8.1CD
    set "ERR=1"
)

echo.
echo Checking 1C exe:
if exist "%V8_EXE%" (
    echo OK: %V8_EXE%
) else (
    echo ERROR: not found: 1cv8.exe
    set "ERR=1"
)

echo.
echo Finished with ERRORLEVEL=%ERR%
exit /b %ERR%
