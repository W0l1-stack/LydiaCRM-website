import { createHmac, timingSafeEqual } from "node:crypto";

// rawBody is a Buffer with the body as it arrived, before any JSON parsing.
export function isGenuine(rawBody, timestamp, signature) {
  if (!/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const digest = createHmac("sha256", process.env.LYDIA_SIGNING_SECRET)
    .update(timestamp + ".").update(rawBody).digest("hex");
  const expected = Buffer.from("sha256=" + digest), given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
