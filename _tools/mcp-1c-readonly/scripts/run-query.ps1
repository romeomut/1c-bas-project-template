$ErrorActionPreference = "Stop"

function Get-ComProp {
    param(
        [Parameter(Mandatory = $true)] $Object,
        [Parameter(Mandatory = $true)] [string] $Name
    )
    return $Object.GetType().InvokeMember(
        $Name,
        [System.Reflection.BindingFlags]::GetProperty,
        $null,
        $Object,
        $null
    )
}

function Convert-ParamValue {
    param($Value)

    if ($null -eq $Value) {
        return $null
    }

    if ($Value -is [System.Management.Automation.PSCustomObject] -and $Value.type) {
        switch ([string]$Value.type) {
            "date" {
                return [datetime]::Parse([string]$Value.value, [Globalization.CultureInfo]::InvariantCulture)
            }
            "datetime" {
                return [datetime]::Parse([string]$Value.value, [Globalization.CultureInfo]::InvariantCulture)
            }
            default {
                return $Value.value
            }
        }
    }

    return $Value
}

try {
    [Console]::InputEncoding = [System.Text.Encoding]::UTF8
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8

    $inputJson = [Console]::In.ReadToEnd()
    $payload = $inputJson | ConvertFrom-Json

    $baseDir = [string]$payload.connection.baseDir
    $user = [string]$payload.connection.user
    $password = [string]$payload.connection.password
    $maxRows = [int]$payload.maxRows

    $connector = New-Object -ComObject V83.COMConnector
    $connectionString = "File='$baseDir';Usr='$user';Pwd='$password';"
    $infobase = $connector.Connect($connectionString)

    $query = $infobase.NewObject("Query")
    $query.Text = [string]$payload.query

    if ($payload.params) {
        foreach ($property in $payload.params.PSObject.Properties) {
            $query.SetParameter($property.Name, (Convert-ParamValue $property.Value))
        }
    }

    $selection = $query.Execute().Select()
    $columns = @()
    foreach ($column in $payload.columns) {
        if ($null -ne $column -and [string]$column -ne "") {
            $columns += [string]$column
        }
    }

    $rows = New-Object System.Collections.Generic.List[object]
    $rowCount = 0

    while ($selection.Next()) {
        if ($rowCount -ge $maxRows) {
            break
        }
        $row = [ordered]@{}
        foreach ($column in $columns) {
            try {
                $value = Get-ComProp $selection $column
                if ($value -is [datetime]) {
                    $row[$column] = $value.ToString("yyyy-MM-ddTHH:mm:ss")
                } elseif ($null -eq $value) {
                    $row[$column] = $null
                } else {
                    $row[$column] = [string]$value
                }
            } catch {
                $row[$column] = $null
            }
        }
        $rows.Add([pscustomobject]$row) | Out-Null
        $rowCount++
    }

    [pscustomobject]@{
        rows = $rows
        rowCount = $rows.Count
        truncated = ($rowCount -ge $maxRows)
        columns = $columns
    } | ConvertTo-Json -Depth 20 -Compress
}
catch {
    [pscustomobject]@{
        error = $_.Exception.Message
        category = $_.CategoryInfo.ToString()
        line = $_.InvocationInfo.ScriptLineNumber
        statement = $_.InvocationInfo.Line
    } | ConvertTo-Json -Depth 10 -Compress
    exit 0
}
