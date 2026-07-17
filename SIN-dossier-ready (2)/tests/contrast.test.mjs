import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const css = await readFile(new URL("../site/styles.css", import.meta.url), "utf8");

function token(name) {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i"));
  assert.ok(match, `CSS token --${name} must exist`);
  return match[1];
}

function luminance(hex) {
  const channels = [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(left, right) {
  const values = [luminance(left), luminance(right)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("core text tokens meet WCAG AA on primary dark surfaces", () => {
  const obsidian = token("obsidian");
  const carbon = token("carbon");
  const crimson = token("crimson");
  const bone = token("bone");
  const steel = token("steel");
  const signalText = token("signal-text");

  for (const [foreground, background, label] of [
    [bone, obsidian, "Bone on Obsidian"],
    [bone, carbon, "Bone on Carbon"],
    [steel, obsidian, "Steel on Obsidian"],
    [steel, carbon, "Steel on Carbon"],
    [signalText, obsidian, "readable signal red on Obsidian"],
    [signalText, carbon, "readable signal red on Carbon"],
    [bone, crimson, "Bone on Crimson"],
  ]) {
    assert.ok(contrast(foreground, background) >= 4.5, `${label} must be at least 4.5:1`);
  }
});

