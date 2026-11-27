import { createHash, timingSafeEqual } from "node:crypto";

export function hashPaymentSubmissionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function matchesPaymentSubmissionToken(token, tokenHash) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) return false;
  if (typeof tokenHash !== "string" || !/^[a-f0-9]{64}$/i.test(tokenHash)) return false;

  const submittedHash = Buffer.from(hashPaymentSubmissionToken(token), "hex");
  const storedHash = Buffer.from(tokenHash, "hex");
  return timingSafeEqual(submittedHash, storedHash);
}
