import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectDir = path.resolve(__dirname, "..");
const toolsDir = path.resolve(projectDir, "..");
const runnerPath = path.join(projectDir, "scripts", "run-query.ps1");

export function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

export function loadEnvironment() {
  loadDotEnv(path.join(toolsDir, "settings.env"));

  if (!process.env.ONEC_BASE_DIR && process.env.BASE_DIR) {
    process.env.ONEC_BASE_DIR = process.env.BASE_DIR;
  }
  if (!process.env.ONEC_USER && process.env.IB_USER) {
    process.env.ONEC_USER = process.env.IB_USER;
  }
  if (!process.env.ONEC_PASSWORD && process.env.IB_PASSWORD) {
    process.env.ONEC_PASSWORD = process.env.IB_PASSWORD;
  }
}

export function getConnectionConfig() {
  loadEnvironment();
  const baseDir = process.env.ONEC_BASE_DIR;
  if (!baseDir) {
    throw new Error("ONEC_BASE_DIR is not set. Put BASE_DIR in _tools/settings.env or pass ONEC_BASE_DIR in MCP env.");
  }
  return {
    baseDir,
    user: process.env.ONEC_USER ?? "",
    password: process.env.ONEC_PASSWORD ?? "",
    maxRows: Number(process.env.ONEC_MAX_ROWS ?? 500),
    timeoutMs: Number(process.env.ONEC_QUERY_TIMEOUT_MS ?? 120000),
  };
}

export function assertReadonlyQuery(text) {
  const normalized = text
    .replace(/--.*$/gm, "")
    .replace(/\/\/.*$/gm, "")
    .trim()
    .toLowerCase();

  const startsReadonly =
    normalized.startsWith("выбрать") || normalized.startsWith("select");
  if (!startsReadonly) {
    throw new Error("Only read-only query text starting with ВЫБРАТЬ is allowed.");
  }

  const forbidden = [
    "записать",
    "удалить",
    "провести",
    "отменитьпроведение",
    "создатьобъект",
    "newobject",
    "execute(",
    "выполнить(",
  ];
  for (const token of forbidden) {
    if (normalized.includes(token)) {
      throw new Error(`Forbidden token in query text: ${token}`);
    }
  }
}

export function inferColumns(queryText) {
  const aliases = [];
  const re = /\b(?:КАК|AS)\s+([A-Za-z_][A-Za-z0-9_]*)/gi;
  let match;
  while ((match = re.exec(queryText)) !== null) {
    const name = match[1];
    if (!aliases.includes(name)) aliases.push(name);
  }
  return aliases;
}

export async function runQuery({
  query,
  params = {},
  columns,
  maxRows,
  readonly = true,
}) {
  if (readonly) assertReadonlyQuery(query);
  const config = getConnectionConfig();
  const payload = {
    connection: config,
    query,
    params,
    columns: columns?.length ? columns : inferColumns(query),
    maxRows: maxRows ?? config.maxRows,
  };

  return await runPowerShellJson(payload, config.timeoutMs);
}

function runPowerShellJson(payload, timeoutMs) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "powershell.exe",
      [
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        runnerPath,
      ],
      {
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
      },
    );

    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`1C query timed out after ${timeoutMs} ms`));
    }, timeoutMs);

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(stderr || stdout || `PowerShell exited with ${code}`));
        return;
      }
      try {
        const parsed = JSON.parse(stdout);
        if (parsed.error) reject(new Error(parsed.error));
        else resolve(parsed);
      } catch (err) {
        reject(new Error(`Invalid PowerShell JSON: ${err.message}\n${stdout}\n${stderr}`));
      }
    });

    child.stdin.end(JSON.stringify(payload));
  });
}

export function textResult(data) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
  };
}

export function q(value) {
  return String(value).replace(/'/g, "''");
}
