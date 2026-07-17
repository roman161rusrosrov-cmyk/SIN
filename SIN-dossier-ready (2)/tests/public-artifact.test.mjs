import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";

const ROOT = new URL("..", import.meta.url).pathname;
const DIST = join(ROOT, "dist");

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(path)));
    if (entry.isFile()) files.push(path);
  }
  return files;
}

test("built page has required semantic zones and one H1", async () => {
  const html = await readFile(join(DIST, "index.html"), "utf8");
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  ["top", "dossier", "appearance", "equipment", "gallery", "timeline", "classified"].forEach(
    (id) => assert.match(html, new RegExp(`id="${id}"`)),
  );
  assert.match(html, /Синицин \[REDACTED\] \[REDACTED\]/);
  assert.match(html, /ЗАСЕКРЕЧЕННО/);
  assert.match(html, /aria-live="polite"/);
});

test("standalone build contains the local verifier and no backend config", async () => {
  const files = await listFiles(DIST);
  assert.ok(files.some((file) => file.endsWith("lock.js")));
  assert.equal(files.some((file) => file.endsWith("config.js")), false);
  const app = await readFile(join(DIST, "app.js"), "utf8");
  assert.match(app, /verifyAccessCode/);
  assert.doesNotMatch(app, /fetch\s*\(/);
});

test("Pages artifact excludes server secrets, hidden content fields, and source maps", async () => {
  const files = await listFiles(DIST);
  const forbidden = [
    ["BIO", "ACCESS", "PASSWORD"].join("_"),
    ["biography", "Body"].join(""),
    ["encrypted", "Body"].join(""),
    ["password", "Hash"].join(""),
    ["cipher", "text"].join(""),
  ];
  assert.equal(files.some((file) => file.endsWith(".map")), false);
  for (const file of files.filter((path) => /\.(?:html|css|js|json|svg|txt|xml)$/.test(path))) {
    const text = await readFile(file, "utf8");
    forbidden.forEach((token) => assert.equal(text.includes(token), false, `${token} found in ${file}`));
  }
});

test("both original source images ship in the visual archive", async () => {
  const files = await listFiles(join(DIST, "assets", "images"));
  assert.ok(files.some((file) => file.endsWith("sin-face-original.png")));
  assert.ok(files.some((file) => file.endsWith("sin-battle-original.png")));
  for (const file of files) {
    assert.ok((await stat(file)).size > 1024, `${file} must contain a valid image payload`);
  }
});
