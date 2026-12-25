// PREVIEW ONLY. A made-up LydiaCRM inside this browser, so that the new pages
// can be tried without a server. Nothing typed here is sent anywhere, and no
// password is kept. Never part of the real site.
"use strict";
(() => {
  const BOX = "lydia-preview", load = () => { try { return JSON.parse(localStorage.getItem(BOX)) || {}; } catch { return {}; } };
  let db = load(); const save = () => { localStorage.setItem(BOX, JSON.stringify(db)); };
  const now = () => new Date().toISOString(), before = (h) => new Date(Date.now() - h * 36e5).toISOString(), id = () => crypto.randomUUID();
  const rnd = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  const contracts = () => fetchReal("api-contracts.js").then((r) => r.text()).then((t) => JSON.parse(t.slice(t.indexOf("["), t.lastIndexOf("]") + 1)));
  const fetchReal = window.fetch.bind(window);
  const fams = [[/contacts|properties|tags/, "Contacts, tags and sites"], [/pipelines|deals/, "Pipeline and deals"], [/^\/api\/v1\/tasks/, "Tasks"], [/work/, "Work and AI Work"], [/requests|tickets|conversations/, "Requests and support"], [/forms|booking|appointments/, "Forms and bookings"], [/jobs|visits/, "Jobs and visits"], [/quotes|invoices/, "Quotes and invoices"], [/automations/, "Automation visibility"]];
  const log = (action, subject) => db.activity.unshift({ occurred_at: now(), actor: db.user.email, action, subject });
  const fresh = (name, email, ws, full) => { db = { signedIn: true, two: full, user: { name, email, role: "owner" }, ws, keys: [], bkeys: [], hooks: [], out: null, beta: false, branches: full ? [{ id: "b1", name: "Lagos", archived: false }, { id: "b2", name: "Ibadan", archived: false }] : [], chosen: [], activity: [] };
    if (full) { db.keys = [{ id: id(), name: "Website contact form", key_prefix: "lyd_k7Qp2m", scopes: ["contacts:write"], created_at: before(700), last_used_at: before(3), revoked_at: null }, { id: id(), name: "Old test key", key_prefix: "lyd_aa31xz", scopes: ["contacts:read"], created_at: before(900), last_used_at: before(800), revoked_at: before(720) }];
      db.beta = true; db.betaAt = before(40); db.chosen = ["b1", "b2"]; db.bkeys = [{ id: id(), name: "n8n, everything", key_prefix: "lydb_6StUAe", operations: "all", scopes: [], created_at: before(30), expires_at: before(-640), last_used_at: before(10), revoked_at: null }]; db.hooks = [{ id: id(), name: "Facebook leads", url: "/api/v1/hooks/preview-only-" + rnd(12), received_count: 48, last_received_at: before(5) }]; db.activity = [{ occurred_at: before(30), actor: email, action: "beta_key_created", subject: "n8n, everything (lydb_6StUAe…)" }, { occurred_at: before(40), actor: email, action: "beta_on", subject: "Branches: 2" }, { occurred_at: before(200), actor: "sam@example.test", action: "incoming_created", subject: "Facebook leads" }, { occurred_at: before(700), actor: email, action: "key_created", subject: "Website contact form (lyd_k7Qp2m…)" }]; } save(); };
  const as = new URLSearchParams(location.search).get("as"); // ?as=new or ?as=ready skips the sign-in
  if (as) { fresh("Ada Example", "ada@example.test", "Bloom & Co.", as === "ready"); if (as === "code") { db.two = false; save(); } }
  const state = () => (db.signedIn ? { signed_in: true, two_step: db.two, user: db.user, workspace: { name: db.ws, plan: "trial", trial_ends_at: new Date(Date.now() + 12.5 * 864e5).toISOString() }, tokens: { access_token: "preview", expires_in: 1800 } } : { signed_in: false });
  const fail = (status, code, message) => { throw { status, code, message }; };
  async function answer(method, path, body) {
    db = load(); const m = method + " " + path.split("?")[0]; let k;
    switch (m) {
      case "POST /auth/console/session": return state();
      case "POST /auth/console/logout": db.signedIn = false; save(); return null;
      case "POST /auth/login": fresh("Wholly", body.email, "Bloom & Co. (preview)", true); return state();
      case "POST /auth/register": fresh(body.name, body.email, body.account_name, false); return state();
      case "POST /me/mfa/setup": { const s = "PREVIEWONLYABCDEFGHIJKLMNOPQRSTU"; return { secret: s, uri: "otpauth://totp/LydiaCRM%20preview?secret=" + s, qr: null }; }
      case "POST /me/mfa/enable": db.two = true; save(); return { recovery_codes: Array.from({ length: 10 }, () => rnd(5) + "-" + rnd(5)), auth: state() };
      case "GET /api-keys": return db.keys;
      case "POST /api-keys": k = { id: id(), name: body.name, scopes: body.scopes, created_at: now(), last_used_at: null, revoked_at: null }; { const secret = "lyd_" + "preview" + rnd(24); k.key_prefix = secret.slice(0, 10); db.keys.push(k); log("key_created", `${k.name} (${k.key_prefix}…)`); save(); return { ...k, secret }; }
      case "GET /branches": return db.branches;
      case "GET /developer/activity": return db.activity;
      case "GET /webhooks/inbound": return db.hooks;
      case "POST /webhooks/inbound": k = { id: id(), name: body.name, url: "/api/v1/hooks/preview-only-" + rnd(12), received_count: 0, last_received_at: null }; db.hooks.push(k); log("incoming_created", body.name); save(); return k;
      case "GET /webhooks/outbound/deliveries": return db.out ? [{ occurred_at: before(2), status: "succeeded", automation_name: "Tell the team about a new lead", detail: "Step executed" }, { occurred_at: before(26), status: "failed", automation_name: "Tell the team about a new lead", detail: "the receiving address refused the call (status 400)" }] : [];
      case "GET /integrations/connections": return db.out ? [db.out] : [];
      case "POST /integrations/connections": db.out = { kind: "automation_webhook", provider: body.provider, signed: Boolean(body.config.signing_secret) }; log("endpoint_connected", new URL(body.config.url).host); save(); return db.out;
      case "DELETE /integrations/connections/automation_webhook": db.out = null; log("endpoint_disconnected", "Outgoing endpoint"); save(); return {};
      case "GET /developer/beta": { const ops = (await contracts()).filter((c) => c.stage === "beta").map((c) => ({ id: c.id, method: c.method, path: c.path, scope: c.scope, family: (fams.find(([r]) => r.test(c.path)) || [, "Requests and support"])[1] })); return { enrollment: { enabled: db.beta, paused: false, branch_ids: db.chosen, changed_at: db.betaAt }, keys: db.bkeys.map((x) => ({ ...x, operations: x.operations === "all" ? ops.map((o) => o.id) : x.operations, active: db.beta && !x.revoked_at && !x.dead })), operations: ops, max_lifetime_hours: 2160 }; }
      case "PUT /developer/beta/enrollment": if (body.enabled === db.beta && JSON.stringify(body.branch_ids) === JSON.stringify(db.chosen)) return {}; db.beta = body.enabled; db.chosen = body.branch_ids; db.betaAt = now(); db.bkeys.forEach((x) => { x.dead = true; }); log(body.enabled ? "beta_on" : "beta_off", "Branches: " + body.branch_ids.length); save(); return {};
      case "POST /developer/beta/keys": { const secret = "lydb_" + "preview" + rnd(24); k = { id: id(), name: body.name, key_prefix: secret.slice(0, 11), operations: body.operations, scopes: [], created_at: now(), expires_at: new Date(Date.now() + body.expires_in_hours * 36e5).toISOString(), last_used_at: null, revoked_at: null }; db.bkeys.push(k); log("beta_key_created", `${k.name} (${k.key_prefix}…)`); save(); return { ...k, secret }; }
      case "GET /developer/beta/events": return [];
    }
    if ((k = path.match(/^\/(?:api-keys|developer\/beta\/keys)\/([\w-]+)(\/rotate)?$/))) { const x = [...db.keys, ...db.bkeys].find((y) => y.id === k[1]), b = path.includes("beta"); if (!x) fail(404, "not_found", "not found"); if (k[2]) { const secret = (b ? "lydb_" : "lyd_") + "preview" + rnd(24); x.key_prefix = secret.slice(0, b ? 11 : 10); x.last_used_at = null; log(b ? "beta_key_rotated" : "key_rotated", x.name); save(); return { ...x, secret }; } x.revoked_at = now(); log(b ? "beta_key_revoked" : "key_revoked", x.name); save(); return {}; }
    if ((k = path.match(/^\/webhooks\/inbound\/([\w-]+)(\/deliveries)?$/))) { const h = db.hooks.find((y) => y.id === k[1]); if (k[2]) return h.received_count ? [5, 9, 30].map((n) => ({ received_at: before(n), payload_bytes: 200 + n, has_idempotency_key: n < 20, contact_id: "x" })) : []; db.hooks = db.hooks.filter((y) => y !== h); log("incoming_deleted", h.name); save(); return {}; }
    fail(404, "not_found", "The preview doesn't have this");
  }
  window.fetch = async (url, options = {}) => {
    const u = new URL(url, location.href); if (u.hostname !== "lydiacrm.duckdns.org") return fetchReal(url, options);
    const born = window.__born ||= Date.now(), net = new URLSearchParams(location.search).get("net"); // ?net=down has no connection for 12 seconds
    if (navigator.onLine === false || (net === "down" && Date.now() - born < 12000)) { await new Promise((r) => setTimeout(r, 200)); throw new TypeError("Failed to fetch"); }
    await new Promise((r) => setTimeout(r, net === "slow" ? 9000 : 700));
    if (/^Bearer lyd/.test((options.headers || {}).Authorization || "")) { const p = u.pathname.split("/"), c = (await contracts()).find((x) => { const t = x.path.split("/"); return x.method === options.method && t.length === p.length && t.every((q, i) => q[0] === "{" || q === p[i]); }); return new Response(JSON.stringify((window.LydiaAnswers || {})[c.id] || {}), { status: c.status, headers: { "content-type": "application/json", "x-request-id": "preview-only" } }); }
    try { const data = await answer(options.method, u.pathname.replace("/api/v1", "") + u.search, options.body && JSON.parse(options.body)); return data === null ? new Response(null, { status: 204 }) : new Response(JSON.stringify({ data, error: null }), { status: 200 }); }
    catch (e) { if (!e.status) throw e; return new Response(JSON.stringify({ data: null, error: e }), { status: e.status }); }
  };
  const bar = document.createElement("p"); bar.className = "preview-bar"; bar.textContent = "Preview with made-up data. Any email and password work, and nothing is sent."; document.body.prepend(bar);
})();
