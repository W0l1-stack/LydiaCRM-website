// Signing in, staying in and signing out, with a made-up server in place of the
// API. It covers what a person sees and what the browser keeps; what the real
// server allows is checked by dashboard-live.test.cjs and by the CRM's own tests.
//
//   JSDOM=/path/to/jsdom node developers/tests/account.test.cjs
"use strict";
const assert = require("node:assert/strict"), { open, until } = require("./page.cjs");
const TOKEN = "token-that-must-stay-in-memory", SITE = "https://developers.lydiacrm.duckdns.org";
const person = (over = {}) => ({ signed_in: true, two_step: true, user: { name: "Ada Example", email: "ada@example.test", role: "owner" }, workspace: { name: "Bloom & Co.", plan: "pro", trial_ends_at: null }, tokens: { access_token: TOKEN, expires_in: 1800 }, ...over });
// One made-up server. `on` answers by "METHOD /path"; the rest is empty lists.
function server(first, on = {}) {
  const s = { now: first, calls: [], hold: null };
  s.fetch = async (url, o) => {
    const p = url.split("/api/v1")[1], key = `${o.method} ${p.split("?")[0]}`; s.calls.push({ key, path: p, ...o });
    if (s.hold && key === s.hold.key) await s.hold.until;
    const say = (status, data, error = null) => new Response(status === 204 ? null : JSON.stringify({ data, error }), { status });
    if (on[key]) { const a = await on[key](o.body && JSON.parse(o.body), p, o); return say(a.status || 200, a.data, a.error); }
    if (key === "POST /auth/console/session") return say(200, s.now);
    if (key === "POST /auth/console/logout") { s.now = { signed_in: false }; return say(204); }
    if (key === "GET /developer/beta") return say(404, null, { code: "not_found", message: "not found" });
    return say(200, []);
  };
  return s;
}
const test = async (name, fn) => { await fn(); console.log("PASS " + name); };
const clean = (...pages) => { for (const p of pages) { assert.deepEqual(p.problems, []); for (const v of Object.values(p.store)) assert.ok(!v.includes(TOKEN) && !/password/i.test(v)); assert.ok(!p.w.document.documentElement.innerHTML.includes(TOKEN)); assert.equal(p.w.sessionStorage.length, 0); } };

(async () => {
  await test("signed out: every page offers Sign in and Create account, and reading asks the server nothing", async () => {
    for (const f of ["index.html", "quickstart.html", "api-reference.html", "beta.html", "incoming-webhooks.html", "outgoing-webhooks.html"]) {
      const s = server({ signed_in: false }), p = open(f, { fetcher: s.fetch }); await new Promise((r) => setTimeout(r, 20));
      assert.deepEqual(p.$$("#session a").map((a) => a.textContent), ["Sign in", "Create account"], f); assert.equal(s.calls.length, 0, f);
      const to = p.$("#session a").getAttribute("href"); assert.equal(to, f === "index.html" ? "signin.html" : "signin.html?next=" + f, f); clean(p);
    }
  });
  await test("a file that the network drops is asked for again, and the page says that it is waiting", async () => {
    const s = server({ signed_in: false }); s.hold = { key: "POST /auth/console/session", until: new Promise(() => {}) };
    const p = open("dashboard.html", { fetcher: s.fetch }), lost = p.w.document.createElement("script"); lost.src = "dashboard.js"; p.w.document.body.append(lost); const before = p.$$("script").length;
    lost.dispatchEvent(new p.w.Event("error")); assert.match(p.$("#view .wait-line").textContent, /opens by itself/);
    await until("another try", () => p.$$("script").length > before); assert.equal(p.$$("script").at(-1).src, lost.src); p.w.close();
  });
  await test("signing in leads back to the page it started from, and the next page knows who it is", async () => {
    const s = server({ signed_in: false }, { "POST /auth/login": ({ password }) => (password === "right" ? { data: person() } : { status: 401, error: { code: "invalid_credentials", message: "x" } }) });
    const p = open("signin.html?next=" + encodeURIComponent("api-reference.html#post-contacts"), { fetcher: s.fetch });
    p.submit("#signin-form"); assert.match(p.$("#signin-form .form-error").textContent, /Enter your email/); assert.equal(s.calls.length, 0);
    p.$("#email").value = "ada@example.test"; p.$("#password").value = "wrong"; p.submit("#signin-form"); await until("refusal", () => /don't match/.test(p.$("#signin-form .form-error").textContent)); assert.equal(p.$("#password").value, ""); assert.equal(p.went.length, 0);
    p.$("#password").value = "right"; p.submit("#signin-form"); await until("in", () => p.went.length); assert.deepEqual(p.went, ["api-reference.html#post-contacts"]); assert.equal(p.$("#password").value, "");
    const call = s.calls.at(-1); assert.equal(call.credentials, "include"); assert.ok(!call.path.includes("stay")); assert.ok(!call.path.includes("right"));
    const n = s.calls.length, q = open("quickstart.html", { fetcher: s.fetch, store: p.store }); assert.match(q.$("#session").textContent, /Dashboard/); assert.match(q.$(".me-list").textContent, /Bloom & Co\./); await new Promise((r) => setTimeout(r, 20)); assert.equal(s.calls.length, n, "a fresh sign-in is not asked about again"); clean(p, q);
  });
  await test("without Keep me signed in, the server is told so", async () => {
    const s = server({ signed_in: false }, { "POST /auth/login": () => ({ data: person() }) }), p = open("signin.html", { fetcher: s.fetch });
    p.$("[name=stay]").checked = false; p.$("#email").value = "ada@example.test"; p.$("#password").value = "x"; p.submit("#signin-form"); await until("in", () => p.went.length); assert.equal(s.calls.at(-1).path, "/auth/login?stay=0"); assert.deepEqual(p.went, ["dashboard.html"]);
  });
  await test("a crafted link can't lead anywhere else after signing in", async () => {
    for (const bad of ["https://evil.test", "//evil.test", "javascript:alert(1)", "../index.html", "dashboard.html?x=//evil.test", "evil.html", "dashboard.html#<img>", "\\\\evil.test"]) {
      const s = server({ signed_in: false }, { "POST /auth/login": () => ({ data: person() }) }), p = open("signin.html?next=" + encodeURIComponent(bad), { fetcher: s.fetch });
      p.$("#email").value = "ada@example.test"; p.$("#password").value = "x"; p.submit("#signin-form"); await until("in", () => p.went.length); assert.deepEqual(p.went, ["dashboard.html"], bad);
    }
  });
  await test("the second step: wrong code, right code, and a sign-in that took too long", async () => {
    let late = false; const s = server({ signed_in: false }, { "POST /auth/login": () => ({ data: { mfa: { challenge: "c1", step: "verify" } } }), "POST /auth/mfa/verify": ({ code }) => (late ? { status: 401, error: { code: "mfa_challenge", message: "x" } } : code === "123456" ? { data: person() } : { status: 401, error: { code: "mfa_code", message: "x" } }) });
    const p = open("signin.html", { fetcher: s.fetch }), begin = async () => { p.$("#email").value = "ada@example.test"; p.$("#password").value = "x"; p.submit("#signin-form"); await until("code wanted", () => !p.$("#code-form").hidden); };
    await begin(); assert.equal(p.$("h1").textContent, "Enter your code"); assert.equal(p.$("#first-step").hidden, true);
    p.$("#code").value = "000000"; p.submit("#code-form"); await until("wrong", () => /isn't right/.test(p.$("#code-form .form-error").textContent)); assert.equal(p.$("#code").value, "");
    late = true; p.$("#code").value = "123456"; p.submit("#code-form"); await until("start again", () => !p.$("#first-step").hidden); assert.match(p.$("#signin-form .form-error").textContent, /took too long/);
    late = false; await begin(); p.$("#code").value = "123456"; p.submit("#code-form"); await until("in", () => p.went.length); clean(p);
  });
  await test("creating an account: a taken email leads to signing in, a new one opens the dashboard", async () => {
    const s = server({ signed_in: false }, { "POST /auth/register": ({ email }) => (email === "old@example.test" ? { status: 409, error: { code: "email_taken", message: "x" } } : { status: 201, data: person({ two_step: false }) }) });
    const p = open("signup.html", { fetcher: s.fetch }), fill = (email) => { for (const [k, v] of Object.entries({ name: "Ada Example", account_name: "Bloom & Co.", email, password: "a-long-enough-one" })) p.$(`#signup-form [name=${k}]`).value = v; p.submit("#signup-form"); };
    fill("old@example.test"); await until("taken", () => p.$("#signup-form .form-error a")); assert.equal(p.$("#signup-form .form-error a").getAttribute("href"), "signin.html"); fill("ada@example.test"); await until("in", () => p.went.length); assert.deepEqual(p.went, ["dashboard.html"]); clean(p);
  });
  await test("the dashboard needs a sign-in, and brings a person back to the same part", async () => {
    const s = server({ signed_in: false }), p = open("dashboard.html#keys", { fetcher: s.fetch }); await until("sent to sign in", () => p.went.length); assert.deepEqual(p.went, ["signin.html?next=" + encodeURIComponent("dashboard.html#keys")]); assert.equal(p.$("#view").textContent, "");
  });
  await test("signing out clears the page at once, a late answer changes nothing, and other tabs follow", async () => {
    const s = server(person(), { "GET /api-keys": () => ({ data: [{ id: "k1", name: "Private key name", key_prefix: "lyd_abc", scopes: ["contacts:read"], created_at: new Date().toISOString() }] }) }), p = open("dashboard.html#keys", { fetcher: s.fetch });
    await until("keys", () => /Private key name/.test(p.$("#view").textContent)); p.keep(); assert.ok(p.store["lydia-developers"]);
    let release; s.hold = { key: "GET /api-keys", until: new Promise((r) => { release = r; }) }; p.w.location.hash = "#overview"; p.w.dispatchEvent(new p.w.HashChangeEvent("hashchange")); await until("asked", () => s.calls.at(-1).key === "GET /branches" || s.calls.filter((c) => c.key === "GET /api-keys").length > 1);
    p.$(".me").click(); p.press("Sign out"); assert.equal(p.$("#view").textContent, "", "cleared before the server answers"); release(); await until("told the server", () => p.went.includes("index.html")); await new Promise((r) => setTimeout(r, 50));
    assert.equal(p.$("#view").textContent, ""); assert.equal(p.w.localStorage.length, 0); const out = s.calls.find((c) => c.key === "POST /auth/console/logout"); assert.equal(out.credentials, "include"); assert.equal(out.headers.Authorization, "Bearer " + TOKEN); clean(p);
    const t = server(person()), other = open("dashboard.html#account", { fetcher: t.fetch }); await until("other tab in", () => /ada@example\.test/.test(other.$("#view").textContent)); other.w.localStorage.clear(); other.w.dispatchEvent(new other.w.StorageEvent("storage", { key: "lydia-developers", newValue: null })); await until("other tab out", () => other.went.length); assert.equal(other.$("#view").textContent, "");
  });
  await test("while a part loads its grey shape shows, and a lost connection or a busy server never shows as an error", async () => {
    let mode = "slow", give; const s = server(person(), { "GET /developer/activity": () => {
      if (mode === "slow") return new Promise((r) => { give = () => r({ data: [] }); });
      if (mode === "off") throw new TypeError("Failed to fetch");
      if (mode === "busy") return { status: 503, error: { code: "x", message: "upstream exploded" } };
      return { data: [{ occurred_at: new Date().toISOString(), actor: "Ada", action: "key_created", subject: "First key" }] };
    } }), p = open("dashboard.html#activity", { fetcher: s.fetch }), text = () => p.$("#view").textContent, again = () => p.w.dispatchEvent(new p.w.HashChangeEvent("hashchange"));
    assert.ok(p.$("#view .bone"), "the page itself brings a shape"); await until("asked", () => give); await until("shape", () => p.$("#view .bones .bone-row")); give(); await until("nothing yet", () => /Nothing yet/.test(text())); assert.ok(!p.$(".bone"));
    for (const m of ["off", "busy"]) {
      mode = m; again(); await until("a line about it", () => /fills in by itself/.test(p.$(".wait-line")?.textContent || "")); assert.ok(p.$("#view .bone")); assert.ok(!/error|exploded|503|can't be reached/i.test(text()), text());
      mode = "on"; if (m === "off") p.w.dispatchEvent(new p.w.Event("online")); else p.press("Try now"); await until("filled in", () => /First key/.test(text())); assert.ok(!p.$(".wait-line,.bone"));
    }
    clean(p);
  });
  await test("Beta, both webhook parts and the account wait behind three dots on a phone", async () => {
    const s = server(person()), p = open("dashboard.html#account", { fetcher: s.fetch }), dots = p.$(".strip .dots"), list = p.$(".strip .dot-list"); await until("in", () => /ada@example/.test(p.$("#view").textContent));
    assert.deepEqual(p.$$(".strip>a").map((a) => a.textContent), ["Overview", "API keys", "Activity"]); assert.deepEqual(p.$$("a", list).map((a) => a.textContent), ["Incoming webhooks", "Outgoing webhooks", "Beta", "Account"]);
    assert.ok(list.hidden && dots.classList.contains("on")); dots.click(); assert.ok(!list.hidden); assert.equal(dots.getAttribute("aria-expanded"), "true"); assert.equal(p.w.document.activeElement, p.$("a", list));
    const key = (k) => p.w.document.activeElement.dispatchEvent(new p.w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })); key("ArrowDown"); assert.equal(p.w.document.activeElement.textContent, "Outgoing webhooks"); key("Escape"); assert.ok(list.hidden); assert.equal(p.w.document.activeElement, dots);
    dots.click(); p.$("main").click(); assert.ok(list.hidden, "a tap elsewhere closes it"); clean(p);
  });
  await test("signing out while offline says so and offers to try again", async () => {
    const s = server(person()), p = open("index.html", { fetcher: s.fetch, store: { "lydia-developers": JSON.stringify({ name: "Ada", email: "ada@example.test", workspace: "Bloom", at: 0 }) } }); await until("checked", () => s.calls.length === 1);
    p.w.fetch = async () => { throw new TypeError("Failed to fetch"); }; p.$(".me").click(); p.press("Sign out"); await until("told", () => p.$("#left")); assert.match(p.$("#left").textContent, /may still be signed in/); assert.equal(p.went.length, 0); p.w.fetch = s.fetch; p.press("Try again", p.$("#left")); await until("out", () => p.went.length);
  });
  await test("a token that ran out is renewed quietly, and an ended sign-in leads to signing in", async () => {
    let refused = 1; const s = server(person(), { "GET /api-keys": () => (refused-- > 0 ? { status: 401, error: { code: "unauthorized", message: "x" } } : { data: [] }) }), p = open("dashboard.html#keys", { fetcher: s.fetch }); await until("renewed", () => /No active keys/.test(p.$("#view").textContent)); assert.equal(s.calls.filter((c) => c.key === "POST /auth/console/session").length, 2);
    refused = 9; const q = open("dashboard.html#keys", { fetcher: async (u, o) => { if (o.headers.Authorization) s.now = { signed_in: false }; return s.fetch(u, o); } }); s.now = person(); await until("ended", () => q.went.length); assert.match(q.went[0], /^signin\.html/);
  });
  await test("without two-step sign-in the private parts offer to set it up; a team member is sent to an admin", async () => {
    const s = server(person({ two_step: false })), p = open("dashboard.html#keys", { fetcher: s.fetch }); await until("set-up", () => /Turn on two-step sign-in/.test(p.$("#view").textContent)); assert.ok(!s.calls.some((c) => c.key === "GET /api-keys"));
    const m = server(person({ user: { name: "Mo", email: "mo@example.test", role: "member" } })), q = open("dashboard.html#keys", { fetcher: m.fetch }); await until("told", () => /ask one of them for a key/.test(q.$("#view").textContent)); assert.ok(!m.calls.some((c) => c.key === "GET /api-keys"));
  });
  await test("Beta: one drop-down shows all it adds in named groups, and turning it on is one step", async () => {
    let on = false; const ops = require("../tools/contracts.cjs").ops.filter((o) => o.stage === "beta").map((o) => ({ id: o.id, family: o.family, method: o.method, path: o.path })), sent = [];
    const s = server(person(), { "GET /developer/beta": () => ({ data: { enrollment: { enabled: on, paused: false, branch_ids: on ? ["b1", "b2"] : [], changed_at: new Date().toISOString() }, operations: ops, keys: [] } }), "GET /branches": () => ({ data: [{ id: "b1", name: "Lagos" }, { id: "b2", name: "Ibadan" }] }), "PUT /developer/beta/enrollment": (b) => { sent.push(b); on = b.enabled; return { data: {} }; } });
    const p = open("dashboard.html#beta", { fetcher: s.fetch }); await until("off", () => /Beta is off in Bloom & Co\./.test(p.$("#view").textContent)); const adds = p.$(".adds"); assert.equal(adds.open, false);
    assert.deepEqual(p.$$(".adds-groups>details>summary b").map((b) => b.textContent), ["Customers", "Sales and money", "Work", "Automations"]); const links = p.$$(".adds li a"); assert.equal(links.length, 64); assert.equal(new Set(links.map((a) => a.hash)).size, 64); assert.equal(p.$$(".adds .count").reduce((n, c) => n + parseInt(c.textContent, 10), 0), 64); assert.equal(p.$$(".adds li").filter((l) => /Team members only/.test(l.textContent)).length, 2);
    p.press("Turn on Beta"); await until("on", () => p.w.location.hash === "#new-key-beta"); assert.deepEqual(sent, [{ enabled: true, branch_ids: ["b1", "b2"] }]); await until("chooser", () => p.$$(".area-group").length === 4); assert.equal(p.$$("input[name=op]").length, 62); assert.equal(p.$$("input[name=op]:checked").length, 0);
    p.press("Read all"); assert.ok(p.$$("input[name=op]:checked").every((i) => ops.find((o) => o.id === i.value).method === "GET")); assert.match(p.$("[type=submit]").textContent, /Create a key for \d+ calls/); p.press("Clear"); assert.equal(p.$$("input[name=op]:checked").length, 0); clean(p);
  });
  await test("the copy on GitHub Pages signs nobody in and leads to the official address", () => {
    const old = { site: "https://w0l1-stack.github.io/LydiaCRM-website" };
    for (const [f, to] of [["signin.html?next=dashboard.html%23keys", SITE + "/developers/signin.html?next=dashboard.html%23keys"], ["signup.html", SITE + "/developers/signup.html"], ["dashboard.html#beta", SITE + "/developers/dashboard.html#beta"], ["manage.html#incoming", SITE + "/developers/manage.html#incoming"]]) assert.deepEqual(open(f, old).went, [to]);
    const p = open("index.html", old); assert.deepEqual(p.went, []); assert.ok(p.$$("a[data-account]").every((a) => a.href.startsWith(SITE + "/developers/")));
    const now = open("manage.html#incoming", { site: SITE }); assert.deepEqual(now.went, ["dashboard.html#incoming"]);
  });
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
