@echo off
rem ============================================================
rem Shared 1C/BAS project settings loader.
rem Real project values live in settings.env.
rem Override file path with ONEC_SETTINGS_FILE if needed.
rem ============================================================

set "TOOLS_DIR=%~dp0"
for %%I in ("%TOOLS_DIR%..") do set "DEFAULT_PROJECT_DIR=%%~fI"

if not defined ONEC_SETTINGS_FILE set "ONEC_SETTINGS_FILE=%TOOLS_DIR%settings.env"

if not exist "%ONEC_SETTINGS_FILE%" (
    echo ERROR: settings file not found:
    echo %ONEC_SETTINGS_FILE%
    echo.
    echo Copy _tools\settings.example.env to _tools\settings.env and fill it once.
    exit /b 1
)

for /f "usebackq eol=# tokens=1,* delims==" %%A in ("%ONEC_SETTINGS_FILE%") do (
    if not "%%~A"=="" call set "%%~A=%%~B"
)

if not defined PROJECT_DIR set "PROJECT_DIR=%DEFAULT_PROJECT_DIR%"
if not defined BASE_DIR set "BASE_DIR=%PROJECT_DIR%\bd"
if not defined CONFIG_FILES_DIR set "CONFIG_FILES_DIR=%PROJECT_DIR%\src\config"
if not defined WORK_DIR set "WORK_DIR=%PROJECT_DIR%\src\work"
if not defined LOG_DIR set "LOG_DIR=%PROJECT_DIR%\logs"
if not defined BACKUP_DIR set "BACKUP_DIR=%PROJECT_DIR%\backup"
if not defined REPORTS_DIR set "REPORTS_DIR=%PROJECT_DIR%\reports"
if not defined XML_DUMP_DIR set "XML_DUMP_DIR=%PROJECT_DIR%\_xml_config_dump"
if not defined DOCS_LOG_DIR set "DOCS_LOG_DIR=%PROJECT_DIR%\_docs_adm\99_Логи"

if not defined V8_EXE goto settings_find_platform
if exist "%V8_EXE%" goto settings_platform_done

:settings_find_platform
set "V8_EXE="

if exist "%ProgramFiles%\1cv8" (
    for /d %%D in ("%ProgramFiles%\1cv8\*") do (
        if not defined V8_EXE if exist "%%D\bin\1cv8.exe" set "V8_EXE=%%D\bin\1cv8.exe"
    )
)

if not defined V8_EXE if exist "%ProgramFiles(x86)%\1cv8" (
    for /d %%D in ("%ProgramFiles(x86)%\1cv8\*") do (
        if not defined V8_EXE if exist "%%D\bin\1cv8.exe" set "V8_EXE=%%D\bin\1cv8.exe"
    )
)

:settings_platform_done

if not defined IB_USER set "IB_USER="
if not defined IB_PASSWORD set "IB_PASSWORD="

set "IB_CONNECT=/F%BASE_DIR% /N%IB_USER% /P%IB_PASSWORD%"
