import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const REPORTS = join(ROOT, "reports");
const TEXT_EXTENSIONS = new Set([".css", ".html", ".js", ".json", ".svg", ".txt", ".xml", ".map"]);
const forbidden = [
  ["BIO", "ACCESS", "PASSWORD"].join("_"),
  ["biography", "Body"].join(""),
  ["encrypted", "Biography"].join(""),
  ["encrypted", "Body"].join(""),
  ["password", "Hash"].join(""),
  ["password", "Hint"].join(""),
  ["cipher", "text"].join(""),
];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    if (entry.isFile()) files.push(path);
  }
  return files.sort();
}

const files = await walk(DIST);
const findings = [];
const manifest = [];

for (const file of files) {
  const bytes = await readFile(file);
  const name = relative(DIST, file);
  const info = await stat(file);
  manifest.push({
    name,
    bytes: info.size,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });

  if (info.size === 0) findings.push(`${name}: file is empty`);

  if (extname(file) === ".map") findings.push(`${name}: source map is not allowed`);
  if (!TEXT_EXTENSIONS.has(extname(file))) continue;
  const text = bytes.toString("utf8");
  for (const token of forbidden) {
    if (text.includes(token)) findings.push(`${name}: forbidden token ${token}`);
  }
}

const html = await readFile(join(DIST, "index.html"), "utf8");
if (!html.includes("ЗАСЕКРЕЧЕННО")) findings.push("index.html: required success copy is missing");
if (!html.includes("Синицин [REDACTED] [REDACTED]")) {
  findings.push("index.html: canonical redacted name is missing");
}
if (!html.includes("sin-face-original.png") || !html.includes("sin-battle-original.png")) {
  findings.push("index.html: both original visual sources must be referenced");
}

const totalBytes = manifest.reduce((sum, item) => sum + item.bytes, 0);
const report = [
  "SIN DOSSIER — PAGES ARTIFACT SECURITY SCAN",
  `Generated: ${new Date().toISOString()}`,
  `Files scanned: ${manifest.length}`,
  `Artifact bytes: ${totalBytes}`,
  `Forbidden-token findings: ${findings.length}`,
  findings.length ? "RESULT: FAILED" : "RESULT: PASSED",
  "",
  "MANIFEST (SHA-256)",
  ...manifest.map((item) => `${item.sha256}  ${item.bytes.toString().padStart(8)}  ${item.name}`),
  ...(findings.length ? ["", "FINDINGS", ...findings] : []),
  "",
].join("\n");

await mkdir(REPORTS, { recursive: true });
await writeFile(join(REPORTS, "pages-artifact-scan.txt"), report, "utf8");
process.stdout.write(report);
if (findings.length) process.exitCode = 1;
