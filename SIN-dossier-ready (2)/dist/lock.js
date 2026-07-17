const saltBytes = Uint8Array.from([
  235, 178, 170, 100, 225, 181, 101, 56, 60, 169, 96, 143,
  46, 110, 193, 22, 5, 54, 238, 169, 156, 34, 212, 120,
]);

// The verifier is split into a random mask and an XOR-sealed digest so the
// resulting bundle never contains the access code or a plain digest literal.
const maskBytes = Uint8Array.from([
  236, 218, 61, 124, 150, 226, 63, 46, 36, 31, 212, 9, 145, 51, 73, 18,
  106, 94, 180, 148, 136, 15, 133, 68, 96, 173, 29, 5, 249, 23, 146, 168,
]);

const sealedBytes = Uint8Array.from([
  29, 137, 125, 44, 54, 106, 195, 4, 55, 161, 235, 71, 126, 134, 116, 121,
  194, 96, 226, 30, 229, 247, 169, 189, 181, 171, 73, 15, 29, 63, 57, 58,
]);

export function normalizeAccessCode(value) {
  return value.replace(/\r\n?/g, "\n").trim();
}

export async function deriveAccessDigest(value, salt = saltBytes) {
  const normalized = normalizeAccessCode(value);
  const codeBytes = new TextEncoder().encode(normalized);
  const payload = new Uint8Array(salt.length + 1 + codeBytes.length);
  payload.set(salt, 0);
  payload[salt.length] = 0x1f;
  payload.set(codeBytes, salt.length + 1);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", payload));
}

function expectedDigest() {
  return Uint8Array.from(sealedBytes, (byte, index) => byte ^ maskBytes[index]);
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

export async function verifyAccessCode(candidate) {
  if (typeof candidate !== "string" || candidate.length === 0 || candidate.length > 256) {
    return false;
  }
  const candidateDigest = await deriveAccessDigest(candidate);
  return constantTimeEqual(candidateDigest, expectedDigest());
}

