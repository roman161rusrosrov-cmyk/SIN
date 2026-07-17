import { verifyAccessCode } from "../site/lock.js";

const candidate = process.env.SIN_DOSSIER_ACCESS_CODE;
if (!candidate) {
  console.error("Set SIN_DOSSIER_ACCESS_CODE before running this check.");
  process.exit(2);
}

if (!(await verifyAccessCode(candidate))) {
  console.error("The supplied access code does not match the standalone verifier.");
  process.exit(1);
}

console.log("Standalone access code verified successfully.");

