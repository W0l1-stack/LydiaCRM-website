// The Manage page against a real local API, under a browser's cross-origin
// rules: sign in, make and revoke a key, set up both webhooks, sign out. It also
// checks what a stolen console token could reach.
//
//   MANAGE_API=http://127.0.0.1:3902 node developers/tests/manage-live.test.cjs
//
// The API needs DEVELOPER_CONSOLE_ORIGINS=https://site.example.test, and must allow webhooks to 127.0.0.1. Local addresses only: the test makes
// its own workspace with fake data.
"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), http = require("node:http"), { randomBytes, createHmac } = require("node:crypto");
const { JSDOM } = require(process.env.JSDOM || "jsdom"), root = path.resolve(__dirname, ".."), SITE = "https://site.example.test";
const api = process.env.MANAGE_API || ""; if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api)) { console.error("Set MANAGE_API to a local API, such as http://127.0.0.1:3902"); process.exit(1); }
const call = async (method, p, token, body) => { const r = await fetch(api + "/api/v1" + p, { method, headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) }, body: body && JSON.stringify(body) }); const j = await r.json().catch(() => ({})); return { status: r.status, data: j.data, error: j.error }; };
const until = async (what, fn) => { for (let i = 0; i < 200; i++) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 50)); } throw new Error("Timed out: " + what); };
const pass = (m) => console.log("PASS " + m);

(async () => {
  const run = randomBytes(3).toString("hex"), email = `owner-${run}@sandbox.example.test`, password = "Qa-" + randomBytes(9).toString("base64url") + "!7";
  const owner = await call("POST", "/auth/register", null, { name: "Test Owner", email, password, account_name: "Console test " + run }); assert.equal(owner.status, 201, JSON.stringify(owner.error)); const full = owner.data.tokens.access_token;

  const log = [], sent = [], blocked = [], strict = require("./browser-fetch.cjs")(SITE, blocked);
  const html = fs.readFileSync(path.join(root, "manage.html"), "utf8"), dom = new JSDOM(html.replace(/<script src="[^"]+"><\/script>/g, ""), { url: SITE + "/developers/manage.html", runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window, $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
  w.AbortController = AbortController; w.confirm = () => true; w.Element.prototype.scrollIntoView = () => {};
  w.fetch = async (url, o) => { sent.push(o); const r = await strict(url, o); log.push(`${o.method} ${new URL(url).pathname} ${r.status}`); return r; };
  w.eval(fs.readFileSync(path.join(root, "manage.js"), "utf8").replace("https://lydiacrm.duckdns.org", api));
  const submit = (s) => $(s).dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true })), row = (t, x) => $$(t + " tbody tr").find((r) => r.textContent.includes(x)), press = (r, x) => [...r.querySelectorAll("button")].find((b) => b.textContent === x).click();

  $("[name=email]").value = email; $("[name=password]").value = "wrong"; submit("#signin-form"); await until("wrong password message", () => /invalid email or password/.test($("#signin-status").textContent));
  assert.equal($("[name=password]").value, ""); $("[name=email]").value = email; $("[name=password]").value = password; submit("#signin-form"); await until("signed in", () => !$("#console").hidden && /No keys yet/.test($("#keys-table").textContent)); pass("sign-in, with a wrong password refused first");

  const token = sent.at(-1).headers.Authorization.slice(7), reach = {};
  for (const [m, p] of [["GET", "/contacts"], ["POST", "/contacts"], ["GET", "/invoices"], ["GET", "/team"], ["PUT", "/me"], ["GET", "/account"], ["GET", "/developer/beta"], ["GET", "/api-keys"]]) reach[m + " " + p] = (await call(m, p, token, m === "GET" ? undefined : { name: "x" })).status;
  for (const [k, v] of Object.entries(reach)) assert.equal(v, /beta|api-keys/.test(k) ? 200 : 403, k + " " + v);
  assert.equal((await call("GET", "/contacts", full)).status, 200); assert.equal((await call("POST", "/integrations/connections", token, { kind: "email", provider: "resend", config: { api_key: "x" } })).status, 403); assert.equal((await call("DELETE", "/integrations/connections/email", token)).status, 403); pass("the console token manages keys and webhooks and nothing else");

  $("#key-form [name=name]").value = "Make: new leads"; submit("#key-form"); await until("key", () => !$("#secret").hidden && row("#keys-table", "Make: new leads")); const secret = $("#secret-value").textContent; assert.match(secret, /^lyd_/); assert.equal((await call("GET", "/contacts", secret)).status, 200);
  assert.ok(!$("#keys-table").textContent.includes(secret)); $("#hide-secret").click(); assert.equal($("#secret-value").textContent, ""); assert.equal(row("#keys-table", "Make").querySelector("td").getAttribute("data-label"), "Name");
  press(row("#keys-table", "Make"), "Rotate"); await until("rotated", () => /^Rotated Make/.test($("#console-status").textContent) && $("#secret-value").textContent); const next = $("#secret-value").textContent; assert.notEqual(next, secret);
  assert.equal((await call("GET", "/contacts", secret)).status, 401); assert.equal((await call("GET", "/contacts", next)).status, 200); assert.equal((await call("GET", "/api-keys", full)).data.filter((k) => k.name === "Make: new leads").length, 1); await until("rotated row", () => row("#keys-table", next.slice(0, 10))); $("#hide-secret").click(); pass("rotating a key shows a new one once and stops the old one at once");
  press(row("#keys-table", "Make"), "Revoke"); await until("revoked", () => /^Revoked/.test($("#console-status").textContent) && !/Active/.test(row("#keys-table", "Make")?.textContent || "")); assert.equal((await call("GET", "/contacts", next)).status, 401); pass("a key is shown once, works, and stops when revoked");

  $("#t-incoming").click(); $("#hook-form [name=name]").value = "Website form"; submit("#hook-form"); const hook = await until("webhook", () => row("#hooks-table", "Website form")), address = new URL(hook.querySelector("code").textContent).pathname;
  const post = (key) => fetch(api + address, { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: '{"contact":{"email":"jo@example.test","name":"Jo"}}' }).then((r) => r.json()); assert.equal((await post("e1")).data.received, true); assert.equal((await post("e1")).data.duplicate, true);
  press(hook, "History"); await until("history", () => $$("#deliveries tbody tr").length === 1 && /Yes/.test($("#deliveries").textContent)); pass("an incoming webhook receives, spots a repeat and shows its history");

  const got = [], receiver = http.createServer((q, s) => { let b = ""; q.on("data", (c) => (b += c)); q.on("end", () => { got.push({ url: q.url, headers: q.headers, body: b }); const nth = got.filter((g) => g.url === q.url).length; s.writeHead(q.url === "/no" ? 400 : q.url === "/down" || (q.url === "/slow-start" && nth < 3) ? 500 : 204).end(); }); }); await new Promise((r) => receiver.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${receiver.address().port}`;
  const signing = randomBytes(24).toString("hex"), genuine = (g) => g.headers["x-lydia-signature"] === "sha256=" + createHmac("sha256", signing).update(g.headers["x-lydia-timestamp"] + "." + g.body).digest("hex");
  $("#t-outgoing").click(); $("#out-form [name=url]").value = "https://127.0.0.1/hook"; $("#out-form [name=signing_secret]").value = signing; submit("#out-form"); await until("connected", () => /^Connected/.test($("#out-status").textContent)).catch((e) => { throw new Error(e.message + ": " + $("#console-status").textContent + " / " + $("#out-status").textContent + " / " + blocked); }); assert.equal($("#out-form [name=signing_secret]").value, "");
  const auto = await call("POST", "/automations", full, { name: "Tell the board", is_active: true, triggers: [{ id: "t1", type: "tag_added", config: { tag: "vip" } }], actions: [{ id: "a1", type: "webhook", config: { url: base + "/ok" } }, { id: "a2", type: "webhook", config: { url: base + "/no" } }, { id: "a3", type: "webhook", config: { url: base + "/slow-start" } }, { id: "a4", type: "webhook", config: { url: base + "/down" } }] }); assert.ok(auto.status < 300, JSON.stringify(auto.error));
  const person = await call("POST", "/contacts", full, { name: "Vi Example", email: "vi@example.test" }); await call("PUT", "/contacts/" + person.data.id, full, { name: "Vi Example", email: "vi@example.test", tags: ["vip"] });
  const to = (u) => got.filter((g) => g.url === u); for (let i = 0; i < 8 && (to("/slow-start").length < 3 || to("/down").length < 3 || !to("/ok").length || !to("/no").length); i++) await new Promise((r) => setTimeout(r, 5000)); assert.ok(got.every(genuine), "signed with the secret from Manage"); assert.ok(got.every((g) => /^evt_[0-9a-f]{32}$/.test(g.headers["x-lydia-event-id"]) && JSON.parse(g.body).event_id === g.headers["x-lydia-event-id"] && /^[123]$/.test(g.headers["x-lydia-delivery-attempt"])), "each event has its ID"); assert.equal(new Set(got.map((g) => g.headers["x-lydia-event-id"])).size, 4, "one ID per event"); for (const u of ["/slow-start", "/down"]) { assert.deepEqual(to(u).map((g) => g.headers["x-lydia-delivery-attempt"]), ["1", "2", "3"], u); assert.equal(new Set(to(u).map((g) => g.headers["x-lydia-event-id"])).size, 1, u); } assert.equal(to("/ok").length, 1); assert.equal(got.filter((g) => g.url === "/no").length, 1);
  await until("delivery log", async () => { $("#out-refresh").click(); await new Promise((r) => setTimeout(r, 200)); return /failed/.test($("#out-table").textContent) && /succeeded/.test($("#out-table").textContent); }); assert.match($("#out-table").textContent, /refused the call \(status 400\)/); await until("the last failure", async () => { $("#out-refresh").click(); await new Promise((r) => setTimeout(r, 300)); return /server error \(status 500\)/.test($("#out-table").textContent); }); assert.equal([...$("#out-table").querySelectorAll("tbody tr")].filter((r) => /succeeded/.test(r.textContent)).length, 2); pass("a failing address gets 3 tries with one event ID, and one that recovers ends as succeeded"); pass("outgoing webhooks carry a signature that the entered secret proves, and both outcomes are in the history");

  $("#out-disconnect").click(); await until("disconnected", () => /No endpoint/.test($("#out-status").textContent)); assert.equal((await call("GET", "/me", token)).status, 200); $("#signout").click(); await until("server sign-out", () => /auth\/console\/logout 204$/.test(log.at(-1))); assert.equal((await call("GET", "/me", token)).status, 401); assert.equal((await call("GET", "/me", full)).status, 200); assert.equal($("#signin-status").textContent, "Signed out."); pass("sign-out ends the sign-in on the server at once, and leaves the CRM's own sign-in alone"); assert.equal($("#console").hidden, true); assert.equal($("#keys-table tbody").textContent + $("#who").textContent, ""); assert.equal(w.localStorage.length + w.sessionStorage.length, 0);
  assert.deepEqual(blocked, []); assert.ok(sent.every((o) => o.credentials === "omit")); pass("sign-out clears the page; no cookie or storage was used");
  console.log(`PASS: ${log.length} calls from the page, all allowed by the exact-origin rules`); receiver.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
