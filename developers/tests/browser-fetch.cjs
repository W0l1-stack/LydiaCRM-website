// fetch() with a browser's cross-origin and cookie rules, for tests that run a
// page's code against a real local API. It asks first (preflight), needs the
// exact origin back, refuses a wildcard, and hides every header that was not
// shared. A jar plays the browser's cookies: they go only with calls that ask
// for them, only below their own path, and the page itself never sees one.
"use strict";
const SAFE_TYPES = /^(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)/;
module.exports = (origin, log = [], jar = null) => async (url, options = {}) => {
  const method = options.method || "GET", headers = new Headers(options.headers), blocked = (why) => { log.push(`${method} ${new URL(url).pathname} blocked: ${why}`); throw new TypeError("Failed to fetch"); };
  const withCookies = options.credentials === "include";
  if (!withCookies && options.credentials !== "omit") blocked("the call doesn't say whether cookies go along");
  if (withCookies && !jar) blocked("cookies are not expected here");
  const allowed = (r) => r.headers.get("access-control-allow-origin") === origin && (withCookies ? r.headers.get("access-control-allow-credentials") === "true" : !r.headers.get("access-control-allow-credentials"));
  const asked = [...headers.keys()].filter((h) => !["accept"].includes(h) && !(h === "content-type" && SAFE_TYPES.test(headers.get(h))));
  if (asked.length || !["GET", "HEAD", "POST"].includes(method)) {
    const p = await fetch(url, { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": method, "Access-Control-Request-Headers": asked.join(",") } });
    const list = (n) => (p.headers.get(n) || "").toLowerCase().split(",").map((x) => x.trim());
    const ok = p.headers.get("access-control-allow-origin") === origin && (!withCookies || p.headers.get("access-control-allow-credentials") === "true");
    if (!p.ok || !ok) blocked("the origin is not allowed");
    if (!asked.every((h) => list("access-control-allow-headers").includes(h))) blocked("a header is not allowed");
    if (!["GET", "HEAD", "POST"].includes(method) && !list("access-control-allow-methods").includes(method.toLowerCase())) blocked("the method is not allowed");
  }
  headers.set("Origin", origin);
  const { credentials, cache, keepalive, referrerPolicy, redirect, signal, ...rest } = options, at = new URL(url).pathname;
  if (withCookies) { const send = [...jar.values()].filter((c) => (at + "/").startsWith(c.path.replace(/\/?$/, "/")) && (!c.ends || c.ends > Date.now())).map((c) => c.name + "=" + c.value); if (send.length) headers.set("Cookie", send.join("; ")); }
  const r = await fetch(url, { ...rest, headers });
  if (withCookies) for (const line of r.headers.getSetCookie()) {
    const [pair, ...attrs] = line.split(/;\s*/), eq = pair.indexOf("="), has = Object.fromEntries(attrs.map((a) => { const [k, v = ""] = a.split("="); return [k.toLowerCase(), v]; }));
    const cookie = { name: pair.slice(0, eq), value: pair.slice(eq + 1), path: has.path || "/", httpOnly: "httponly" in has, sameSite: has.samesite, secure: "secure" in has, ends: has["max-age"] ? Date.now() + has["max-age"] * 1000 : has.expires ? Date.parse(has.expires) : 0 };
    if (!cookie.value || (has["max-age"] && Number(has["max-age"]) <= 0) || (cookie.ends && cookie.ends <= Date.now())) jar.delete(cookie.name); else jar.set(cookie.name, cookie);
  }
  if (!allowed(r)) blocked("the answer is not shared with this origin");
  const shared = new Set(["cache-control", "content-language", "content-length", "content-type", "expires", "last-modified", "pragma", ...(r.headers.get("access-control-expose-headers") || "").toLowerCase().split(",").map((x) => x.trim())]);
  return new Response([204, 304].includes(r.status) ? null : await r.arrayBuffer(), { status: r.status, headers: [...r.headers].filter(([k]) => shared.has(k)) });
};
