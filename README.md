# 1C/BAS Project Template

Рабочий шаблон для доработок файловой базы 1С/BAS.

## Документация

- `_docs_adm/PROJECT_RULES.md` - обязательные правила разработки.
- `_tools/settings.example.env` - шаблон внешних настроек проекта.
- `_tools/mcp-1c-readonly/README.md` - read-only MCP для запросов к базе.
- `.gitignore` - исключения для базы, выгрузок, логов, бэкапов и локальных настроек.

Перед началом разработки прочитайте `_docs_adm/PROJECT_RULES.md`.

## Быстрый Старт

1. Заполните `_tools/settings.env` по шаблону `_tools/settings.example.env`.
2. Проверьте окружение:

```bat
_tools\00_diagnostics.bat
```

3. Откройте конфигуратор или предприятие:

```bat
_tools\05_open_designer.bat
_tools\06_open_enterprise.bat
```

## Основной Цикл

```bat
_tools\02_dump_config_to_files.bat
_tools\03_load_selected_files.bat
_tools\04_update_db_config.bat
```

Для полной загрузки используется `_tools\03_load_config_from_files.bat`.
Для резервной выгрузки `.cf` используется `_tools\07_dump_cf.bat`.

Детальные правила безопасности, частичной загрузки, именования, проверки и документирования описаны в `_docs_adm/PROJECT_RULES.md`.

## MCP Read-Only

Установка зависимостей:

```bat
_tools\mcp-1c-readonly\install_deps.bat
```

Проверка подключения:

```bat
_tools\mcp-1c-readonly\test_query.bat
```
