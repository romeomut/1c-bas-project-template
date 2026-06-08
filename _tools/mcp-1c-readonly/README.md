# mcp-1c-readonly

Local read-only MCP server for 1C/BAS investigations through `V83.COMConnector`.

The server is project-local and reads shared project settings from:

```text
_tools/settings.env
```

By default it uses:

```text
BASE_DIR
IB_USER
IB_PASSWORD
```

The same values can be overridden through MCP environment variables:

```text
ONEC_BASE_DIR
ONEC_USER
ONEC_PASSWORD
ONEC_QUERY_TIMEOUT_MS
ONEC_MAX_ROWS
```

## Install

Run once after cloning:

```bat
_tools\mcp-1c-readonly\install_deps.bat
```

`node_modules` is not stored in the repository. Dependencies are restored from
`package-lock.json`.

## Quick Test

After installing dependencies and filling `_tools/settings.env`:

```bat
_tools\mcp-1c-readonly\test_query.bat
```

Expected result includes one row with value `1`.

## MCP Client Config

Use an absolute path to `src/server.js` in your MCP client config:

```json
{
  "mcpServers": {
    "1c-readonly": {
      "command": "cmd",
      "args": [
        "/c",
        "node",
        "C:\\Path\\To\\project\\_tools\\mcp-1c-readonly\\src\\server.js"
      ]
    }
  }
}
```

## Tools

- `onec_query_readonly` - runs a read-only 1C query.
- `onec_find_document` - finds documents by metadata name, number, date, organization, or employee.
- `onec_get_tabular_section` - reads explicit fields from a document tabular section.
- `onec_trace_vacation_average` - traces vacation average salary rows.

For stable JSON keys, use ASCII aliases in query fields.
