// fetch() with a browser's cross-origin rules, for tests that run a page's code
// against a real local API: it asks first (preflight), needs the exact origin
// back, refuses a wildcard, and hides every header that was not shared.
"use strict";
const SAFE_TYPES = /^(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)/;
module.exports = (origin, log = []) => async (url, options = {}) => {
  const method = options.method || "GET", headers = new Headers(options.headers), blocked = (why) => { log.push(`${method} ${new URL(url).pathname} blocked: ${why}`); throw new TypeError("Failed to fetch"); };
  if (options.credentials !== "omit") blocked("credentials were not left out");
  const allowed = (r) => r.headers.get("access-control-allow-origin") === origin && !r.headers.get("access-control-allow-credentials");
  const asked = [...headers.keys()].filter((h) => !["accept"].includes(h) && !(h === "content-type" && SAFE_TYPES.test(headers.get(h))));
  if (asked.length || !["GET", "HEAD", "POST"].includes(method)) {
    const p = await fetch(url, { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": method, "Access-Control-Request-Headers": asked.join(",") } });
    const list = (n) => (p.headers.get(n) || "").toLowerCase().split(",").map((x) => x.trim());
    if (!p.ok || !allowed(p)) blocked("the origin is not allowed");
    if (!asked.every((h) => list("access-control-allow-headers").includes(h))) blocked("a header is not allowed");
    if (!["GET", "HEAD", "POST"].includes(method) && !list("access-control-allow-methods").includes(method.toLowerCase())) blocked("the method is not allowed");
  }
  headers.set("Origin", origin);
  const { credentials, cache, referrerPolicy, redirect, signal, ...rest } = options, r = await fetch(url, { ...rest, headers });
  if (!allowed(r)) blocked("the answer is not shared with this origin");
  const shared = new Set(["cache-control", "content-language", "content-length", "content-type", "expires", "last-modified", "pragma", ...(r.headers.get("access-control-expose-headers") || "").toLowerCase().split(",").map((x) => x.trim())]);
  return new Response([204, 304].includes(r.status) ? null : await r.arrayBuffer(), { status: r.status, headers: [...r.headers].filter(([k]) => shared.has(k)) });
};
