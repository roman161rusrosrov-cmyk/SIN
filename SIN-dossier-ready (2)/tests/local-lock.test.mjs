import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";

import {
  deriveAccessDigest,
  normalizeAccessCode,
  verifyAccessCode,
} from "../site/lock.js";

test("local access code normalization is explicit and stable", () => {
  assert.equal(normalizeAccessCode("  alpha\r\n"), "alpha");
  assert.equal(normalizeAccessCode("alpha beta"), "alpha beta");
});

test("local digest uses SHA-256 with salt and a fixed separator", async () => {
  const salt = Uint8Array.from([1, 2, 3, 4]);
  const actual = await deriveAccessDigest(" test-code ", salt);
  const expected = createHash("sha256")
    .update(Buffer.from([1, 2, 3, 4, 0x1f]))
    .update("test-code", "utf8")
    .digest("hex");
  assert.equal(Buffer.from(actual).toString("hex"), expected);
});

test("local verifier rejects empty and incorrect values", async () => {
  assert.equal(await verifyAccessCode(""), false);
  assert.equal(await verifyAccessCode("definitely-not-the-release-code"), false);
  assert.equal(await verifyAccessCode("x".repeat(257)), false);
});

