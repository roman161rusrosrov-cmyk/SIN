import assert from "node:assert/strict";
import { test } from "node:test";

import { dossier } from "../content/character.mjs";

function walk(value, path = "root") {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, `${path}[${index}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      assert.notEqual(item, undefined, `${path}.${key} must not be undefined`);
      assert.notEqual(item, null, `${path}.${key} must not be null`);
      if (typeof item === "string") assert.ok(item.trim(), `${path}.${key} must not be empty`);
      walk(item, `${path}.${key}`);
    }
  }
}

test("canonical open dossier fields stay exact", () => {
  assert.equal(dossier.character.displayName, "Синицин [REDACTED] [REDACTED]");
  assert.equal(dossier.character.callsign, "Sin");
  assert.equal(dossier.character.age, "34 года");
  assert.equal(dossier.character.birthplace, "Расония");
  assert.deepEqual(dossier.character.traits, ["честный", "строгий"]);
  assert.equal(dossier.character.objectId, "SIN-034");
  assert.equal(dossier.classified.successCopy, "ЗАСЕКРЕЧЕННО");
});

test("both canonical images retain declared source dimensions", () => {
  for (const image of Object.values(dossier.images)) {
    assert.equal(image.width, 1672);
    assert.equal(image.height, 941);
    assert.match(image.alt, /Sin/);
    assert.match(image.original, /\.png$/);
  }
});

test("content model has no empty values or secret-bearing fields", () => {
  walk(dossier);
  const keys = JSON.stringify(dossier);
  const forbiddenKeys = [
    ["biography", "Body"].join(""),
    ["encrypted", "Body"].join(""),
    ["password", "Hash"].join(""),
    ["password", "Hint"].join(""),
  ];
  forbiddenKeys.forEach((key) => assert.equal(keys.includes(key), false));
});

