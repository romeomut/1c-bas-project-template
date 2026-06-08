@echo off
chcp 1251 >nul
setlocal EnableDelayedExpansion

call "%~dp0_settings.bat"

set "LOAD_LIST=%WORK_DIR%\load_list.txt"
set "LOAD_LIST_RUNTIME=%WORK_DIR%\load_list_runtime.txt"
set "LOG_FILE=%LOG_DIR%\03_load_selected_files.log"

echo.
echo ============================================================
echo DANGER: PARTIAL LOAD CONFIGURATION FROM SELECTED FILES.
echo Run this script only after a separate explicit approval.
echo.
echo Base: %BASE_DIR%
echo Config files dir: %CONFIG_FILES_DIR%
echo Load list: %LOAD_LIST%
echo Log: %LOG_FILE%
echo ============================================================
echo.

if not exist "%LOAD_LIST%" (
    echo ERROR: load list not found:
    echo %LOAD_LIST%
    exit /b 1
)

if not exist "%V8_EXE%" (
    echo ERROR: 1C executable not found:
    echo %V8_EXE%
    exit /b 1
)

if not exist "%CONFIG_FILES_DIR%" (
    echo ERROR: config files dir not found:
    echo %CONFIG_FILES_DIR%
    exit /b 1
)

if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

echo Files to load:
echo ------------------------------------------------------------
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference = 'Stop'; Get-Content -LiteralPath $env:LOAD_LIST -Encoding UTF8"
if errorlevel 1 (
    echo ERROR: cannot read load_list.txt as UTF-8.
    exit /b 1
)
echo ------------------------------------------------------------
echo.

echo Preparing runtime load list...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference = 'Stop'; $Utf8Strict = New-Object System.Text.UTF8Encoding -ArgumentList $false, $true; $Utf8Bom = New-Object System.Text.UTF8Encoding -ArgumentList $true; $SourceDir = $env:CONFIG_FILES_DIR; $RuntimeList = $env:LOAD_LIST_RUNTIME; $Lines = [System.IO.File]::ReadAllLines($env:LOAD_LIST, $Utf8Strict); $Files = New-Object System.Collections.Generic.List[string]; foreach ($Line in $Lines) { $Trimmed = $Line.Trim(); if ($Trimmed -eq '' -or $Trimmed.StartsWith('#')) { continue }; $SourceFile = [System.IO.Path]::Combine($SourceDir, $Trimmed); if (-not [System.IO.File]::Exists($SourceFile)) { throw ('File from load_list.txt not found: ' + $SourceFile) }; $Files.Add($Trimmed) }; if ($Files.Count -eq 0) { throw 'load_list.txt does not contain files to load.' }; [System.IO.File]::WriteAllLines($RuntimeList, $Files, $Utf8Bom); Write-Host ('Prepared files: ' + $Files.Count)"
if errorlevel 1 (
    echo ERROR: cannot prepare runtime load list.
    del "%LOAD_LIST_RUNTIME%" 2>nul
    exit /b 1
)

echo Checking files from load list completed.

del "%LOG_FILE%" 2>nul

echo.
echo Partial load config from files started...
echo.

"%V8_EXE%" DESIGNER /F"%BASE_DIR%" /N"%IB_USER%" /P"%IB_PASSWORD%" /DisableStartupMessages /LoadConfigFromFiles "%CONFIG_FILES_DIR%" -Format Hierarchical -listfile "%LOAD_LIST_RUNTIME%" /Out "%LOG_FILE%" -NoTruncate

set "ERR=%ERRORLEVEL%"
del "%LOAD_LIST_RUNTIME%" 2>nul

echo.
echo Finished with ERRORLEVEL=%ERR%
echo See log: %LOG_FILE%

exit /b %ERR%
