// The pages, 68 calls, samples, copy, Try it and keyboard use, in jsdom.
// jsdom runs the scripts but draws nothing, so this says nothing about layout.
//
//   npm install jsdom   (anywhere; or set JSDOM to its folder)
//   node developers/tests/portal.test.cjs
//
// With LYDIA_SANDBOX_URL, LYDIA_BETA_KEY and LYDIA_QUICKSTART_KEY set, Try it
// also sends real reads and two writes to that sandbox, under a browser's
// cross-origin rules. Start the sandbox edge with
// EDGE_CONSOLE_ORIGIN=https://site.example.test for that part.
"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { JSDOM, VirtualConsole } = require(process.env.JSDOM || "jsdom");
const root = path.resolve(__dirname, ".."), { ops } = require("../tools/contracts.cjs"), Samples = require("../api-samples.js"), Tester = require("../api-tester.js");
const PAGES = ["index.html", "quickstart.html", "api-reference.html", "beta.html", "incoming-webhooks.html", "outgoing-webhooks.html"], ACCOUNT = ["signin.html", "signup.html", "dashboard.html", "manage.html"], ALL = [...PAGES, ...ACCOUNT];
const text = (f) => fs.readFileSync(path.join(root, f), "utf8");
const problems = [];
function open(file, hash = "", { fetcher } = {}) {
  const virtualConsole = new VirtualConsole(); virtualConsole.on("jsdomError", (e) => { if (!/scrollTo|navigation/.test(e.message)) problems.push(file + ": " + e.message); });
  const copied = [];
  const dom = new JSDOM(text(file).replace(/<script src="[^"]+"><\/script>/g, ""), {
    url: "https://site.example.test/developers/" + file + hash, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole,
    beforeParse(w) {
      w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
      if (!w.HTMLDialogElement.prototype.showModal) { w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); }; w.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new w.Event("close")); }; }
      Object.defineProperty(w.navigator, "clipboard", { value: { writeText: async (t) => { copied.push(t); } } });
      w.fetch = fetcher || ((url) => { if (!/\/auth\/console\/session$/.test(url)) problems.push(file + ": unexpected request " + url); return Promise.reject(new TypeError("Failed to fetch")); }); w.AbortController = AbortController;
    },
  });
  for (const m of text(file).matchAll(/<script src="([^"]+)">/g)) dom.window.eval(text(m[1]));
  const $ = (s) => dom.window.document.querySelector(s), $$ = (s) => [...dom.window.document.querySelectorAll(s)];
  const set = (s, v) => { const n = typeof s === "string" ? $(s) : s; n.value = v; n.dispatchEvent(new dom.window.Event("input", { bubbles: true })); n.dispatchEvent(new dom.window.Event("change", { bubbles: true })); };
  const pick = (s) => { $(s).checked = true; $(s).dispatchEvent(new dom.window.Event("input", { bubbles: true })); };
  return { w: dom.window, $, $$, set, pick, copied, tick: () => new Promise((r) => setTimeout(r, 0)) };
}
const results = [], test = async (name, fn) => { await fn(); results.push(name); console.log("PASS " + name); };

(async () => {
  await test("all pages: every link, anchor, script and image exists", () => {
    const ids = new Map(ALL.map((p) => [p, new Set([...text(p).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))])); let n = 0;
    const special = { "api-reference.html": ["beta", "quickstart"], "dashboard.html": ["overview", "keys", "new-key", "new-key-beta", "incoming", "outgoing", "beta", "activity", "account", "security"] };
    for (const p of ALL) {
      for (const [, href] of [...text(p).matchAll(/(?:href|src)="([^"]+)"/g)].concat(p === "index.html" ? [...text("portal-index.js").matchAll(/"((?:[\w-]+)\.html(?:#[\w-]+)?)"/g)] : [])) {
        n++; if (/^https:/.test(href)) { assert.match(href, /^https:\/\/lydiacrm\.duckdns\.org(\/(forgot-password|settings\?section=account|billing))?$/, p + ": unexpected outside link " + href); continue; }
        const [f, query] = (/\?next=/.test(href) ? href : href + "?").split("?"); if (query) { const back = decodeURIComponent(query.slice(5)).split(/[?#]/); assert.ok(fs.existsSync(path.join(root, back[0])), `${p}: ${href}`); if (back[0] === "dashboard.html" && back[1]) assert.ok(special[back[0]].includes(back[1]), href); }
        const [file, hash] = f.split("#"), target = file || p;
        assert.ok(fs.existsSync(path.join(root, target)), `${p}: ${href} is missing`);
        if (hash && ids.has(target)) assert.ok(ids.get(target).has(hash) || special[target]?.includes(hash), `${p}: #${hash} is missing in ${target}`);
      }
      const all = [...text(p).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(all).size, all.length, p + ": repeated id " + all.find((x, i) => all.indexOf(x) !== i));
    }
    assert.ok(n > 300);
  });
  await test("all pages: the same six guides, one title, labels, an account area and no inline code", () => {
    for (const p of ALL) {
      const { $, $$ } = open(p);
      assert.ok($("#session"), p + ": account area"); const guides = PAGES.includes(p);
      if (guides || p === "dashboard.html") assert.deepEqual($$('nav[aria-label="Developer documentation"] a').map((a) => a.getAttribute("href")), PAGES);
      if (guides) assert.equal($('nav[aria-label="Developer documentation"] [aria-current=page]').getAttribute("href"), p); else assert.equal($("meta[name=robots]").content, "noindex");
      for (const f of $$("form[method=post]")) assert.ok(f.querySelector("[type=submit]"), p + ": form without a button");
      if (guides && p !== "index.html") assert.ok($(".crumbs a[href='index.html']"), p + ": breadcrumb");
      assert.equal($$("h1").length, 1, p + ": h1");
      for (const i of $$("input,select,textarea")) assert.ok(i.labels?.length || i.getAttribute("aria-label"), `${p}: ${i.outerHTML.slice(0, 80)} has no label`);
      for (const b of $$("button")) assert.ok(b.textContent.trim() || b.getAttribute("aria-label"), p + ": button without a name");
      for (const i of $$("img")) assert.ok(i.alt); for (const t of $$("table")) assert.ok(t.caption && t.querySelector("th[scope],th"), p + ": table without a caption");
      assert.equal($$("[style],style,[onclick]").length, 0); assert.ok($("meta[http-equiv=Content-Security-Policy]").content.includes("script-src 'self'"));
      let level = 0; for (const h of $$("main h1,main h2,main h3,main h4")) { if (h.closest("dialog,.op")) continue; const l = +h.tagName[1]; assert.ok(l <= level + 1 || !level, `${p}: heading jumps at ${h.textContent}`); level = l; }
    }
  });
  await test("no key, private address or live write in any file", () => {
    for (const f of fs.readdirSync(root).filter((x) => /\.(html|js|json|css)$/.test(x))) assert.doesNotMatch(text(f), /lydb?_[A-Za-z0-9_-]{12,}|eyJ[A-Za-z0-9_-]{20,}|[a-z0-9-]{12,}-8080\.app\.github\.dev|@gmail\.com/, f);
  });
  await test("home and guides: search finds guides and calls, Escape and phone menu work", () => {
    const { w, $, $$, set } = open("index.html");
    $("[data-find]").click(); assert.ok($("#finder").open);
    set("#finder-input", "create contact"); assert.equal($("#finder li a").getAttribute("href"), "api-reference.html#post-contacts");
    set("#finder-input", "signature"); assert.ok($$("#finder li a").some((a) => a.getAttribute("href") === "outgoing-webhooks.html#signature"));
    set("#finder-input", "zzzz"); assert.match($("#finder [role=status]").textContent, /Nothing matches/);
    const menu = $(".menu"); assert.equal(menu.hidden, false); menu.click(); assert.equal(menu.getAttribute("aria-expanded"), "true"); assert.equal(w.document.activeElement.textContent, "Close"); assert.ok($("main").inert); assert.equal($(".shade").hidden, false);
    w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); assert.equal(menu.getAttribute("aria-expanded"), "false"); assert.equal(w.document.activeElement, menu); assert.ok(!$("main").inert);
    assert.equal($$("#tasks+.folds>details").length, 4); for (const h of ["dashboard.html#new-key", "dashboard.html#incoming", "dashboard.html#outgoing", "dashboard.html#beta"]) assert.ok($(`#tasks+.folds a.btn[href="${h}"]`), h); assert.equal($$("#resources+.folds .groups a").length, 9);
  });
  await test("API reference: 68 cards, search, both filters, links and old addresses", async () => {
    const { w, $, $$, set } = open("api-reference.html"); const shown = () => $$("[data-op]").filter((n) => !n.hidden).length;
    assert.equal($$(".op").length, 68); assert.equal(new Set($$(".op").map((n) => n.id)).size, 68); assert.equal(shown(), 68); assert.equal($("#details").hidden, true);
    set("#api-stage", "beta"); assert.equal(shown(), 64); set("#api-stage", "quickstart"); assert.equal(shown(), 4); set("#api-stage", "all");
    for (const m of ["GET", "POST", "PUT", "PATCH"]) { set("#api-method", m); assert.equal(shown(), ops.filter((o) => o.method === m).length); } set("#api-method", "all");
    set("#api-find", "nothing-like-this"); assert.equal($("#api-empty").hidden, false); $("#api-reset").click(); assert.equal(shown(), 68);
    for (const o of ops) { w.location.hash = "#" + o.id; w.dispatchEvent(new w.HashChangeEvent("hashchange")); assert.deepEqual($$(".op").filter((n) => !n.hidden).map((n) => n.id), [o.id]); assert.equal(w.document.activeElement.textContent, o.title); assert.equal($(".tree [aria-current]").hash, "#" + o.id); }
    for (const [old, now] of [["list-contacts", "get-contacts"], ["read-contact", "get-contacts-id"], ["create-contact", "post-contacts"], ["read-ai-work", "get-ai-work"]]) assert.ok(!open("api-reference.html", "#" + old).$("#" + now).hidden);
    const b = open("api-reference.html", "#beta"); assert.equal(b.$$("[data-op]").filter((n) => !n.hidden).length, 64);
  });
  await test("every call shows its own method, address, permission, fields and errors", () => {
    const { $ } = open("api-reference.html");
    for (const o of ops) {
      const t = $("#" + o.id + " .text").textContent; for (const x of [o.method, o.path, o.scope, o.use, o.purpose, o.how]) assert.ok(t.includes(x), o.id + " " + x);
      for (const list of [o.pathParams, o.query, o.method === "GET" ? [] : o.body || []]) for (const f of list) { assert.ok(t.includes(f.name + " " + (f.required ? "required" : "optional")), `${o.id}: ${f.name}`); for (const v of f.enum || []) assert.ok(t.includes(v), `${o.id}: ${v}`); if (f.maxLength) assert.ok(t.includes(`Up to ${f.maxLength} characters`)); }
      assert.match(t, /401 unauthorized/); assert.match(t, /How to fix it/); assert.match(o.purpose, /^To /); assert.ok(o.how.length > 40, o.id);
    }
    assert.equal(new Set(ops.map((o) => o.purpose)).size, 68); assert.equal(new Set(ops.map((o) => o.how)).size, 68);
    for (const p of ["quickstart", "api-reference", "beta", "incoming-webhooks", "outgoing-webhooks"]) assert.match(open(p + ".html").$("main .about").textContent, /^Purpose/, p);
    assert.equal(ops.filter((o) => o.refusal).length, 2);
    for (const o of ops.filter((x) => x.refusal)) assert.match($("#" + o.id).textContent, /always gets 403 here, on purpose/);
  });
  await test("68 calls: seven languages switch and copy exactly", async () => {
    const { w, $, set, copied } = open("api-reference.html"), contracts = w.LydiaContracts; let n = 0;
    for (const [lang] of Samples.LANGUAGES) {
      set("#get-contacts select", lang);
      for (const c of contracts) { const want = Samples.build(c, lang, c.example); assert.equal($(`#${c.id} [data-sample] code`).textContent, want); n++; if (c.method === "GET") assert.doesNotMatch(want, /Content-Type/); }
      const c = contracts[n % 68]; $(`#${c.id} [data-sample] [data-copy]`).click(); await Promise.resolve(); assert.equal(copied.at(-1), Samples.build(c, lang, c.example)); await new Promise((r) => setTimeout(r, 0)); assert.equal($(`#${c.id} [data-sample] .said`).textContent, "Copied");
    }
    assert.equal(n, 476);
    $("#get-contacts .route [data-copy]").click(); await Promise.resolve(); assert.equal(copied.at(-1), "/api/v1/contacts");
    const out = open("outgoing-webhooks.html"); for (const [lang] of Samples.LANGUAGES) { out.set("[data-languages] select", lang); assert.match(out.$("[data-languages] code").textContent, /sha256/i); }
  });
  await test("Try it rules: sandbox addresses only, right key, exact values", () => {
    for (const bad of ["https://lydiacrm.duckdns.org", "http://x-8080.app.github.dev", "https://app.github.dev.evil.test", "https://evil.test/x.app.github.dev", "https://a:b@x-8080.app.github.dev", "javascript:alert(1)", "https://sandbox.lydiacrm.test", ""]) assert.ok(Tester.sandboxAddress(bad).error, bad);
    assert.equal(Tester.sandboxAddress("https://name-8080.app.github.dev/api/v1/").origin, "https://name-8080.app.github.dev"); assert.equal(Tester.sandboxAddress("http://127.0.0.1:8080").origin, "http://127.0.0.1:8080");
    assert.match(Tester.checkKey({ stage: "beta" }, "lyd_abcdefghijkl"), /lydb_/); assert.match(Tester.checkKey({ stage: "quickstart" }, "lydb_abcdefghijkl"), /lyd_/); assert.equal(Tester.checkKey({ stage: "beta" }, "lydb_abcdefghijkl"), "");
    const w = open("api-reference.html").w; let n = 0;
    for (const c of w.LydiaContracts) {
      const input = () => ({ path: { ...c.example.path }, query: { ...c.example.query }, bodyText: c.body ? JSON.stringify(c.example.body) : "" });
      assert.deepEqual(Tester.validate(c, input()), { errors: [], warnings: [] }, c.id);
      for (const p of c.pathParams) { const x = input(); x.path[p.name] = "nope"; assert.ok(Tester.validate(c, x).errors.length, c.id); n++; }
      for (const f of c.body || []) {
        if (f.required) { const b = JSON.parse(JSON.stringify(c.example.body)); delete b[f.name]; assert.ok(Tester.validate(c, { ...input(), bodyText: JSON.stringify(b) }).errors.some((e) => e.message.startsWith(f.name + ":")), `${c.id} ${f.name}`); n++; }
        if (f.enum) { assert.ok(Tester.validate(c, { ...input(), bodyText: JSON.stringify({ ...c.example.body, [f.name]: "not_a_value" }) }).errors.length); n++; }
      }
      for (const f of c.query.filter((q) => q.enum || q.type === "uuid")) { const x = input(); x.query[f.name] = "not_a_value"; assert.ok(Tester.validate(c, x).errors.length, c.id + f.name); n++; }
      if (c.body) { assert.match(Tester.validate(c, { ...input(), bodyText: "{oops" }).errors[0].message, /not valid JSON/); assert.match(Tester.validate(c, { ...input(), bodyText: JSON.stringify({ ...c.example.body, made_up: 1 }) }).warnings[0], /made_up/); n += 2; }
    }
    console.log(`     ${n} wrong values caught before sending`);
  });
  await test("Try it: all 68 simulate with a label, and never claim a time or a request", async () => {
    const { w, $, tick } = open("api-reference.html");
    for (const c of w.LydiaContracts) {
      $(`#${c.id} [data-try]`).click(); assert.ok($("#tester").open); assert.ok($("input[value=simulate]").checked, "simulate is the default"); assert.equal($("#t-connect").hidden, true); assert.equal($("#t-send").textContent, "Simulate");
      $("#t-form").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true })); await tick();
      const t = $("#t-result").textContent; assert.match(t, /Simulated answer\. Nothing was sent\./); assert.ok(t.includes(String(c.status))); assert.doesNotMatch(t, /\d+ ms/); assert.match(t, /no request was made/); assert.ok($("#t-result").classList.contains("sim"));
      $("#t-close").click(); assert.ok(!$("#tester").open);
    }
  });
  await test("Try it: values change the code, errors take focus, writes need a tick, keys are dropped", async () => {
    const calls = [], fetcher = async (url, o) => { calls.push([url, o]); return new Response('{"data":{"id":"x"},"error":null}', { status: 201, headers: { "content-type": "application/json", "x-request-id": "req-12345678" } }); };
    const { w, $, $$, set, pick, tick } = open("api-reference.html", "#post-contacts", { fetcher }), submit = async () => { $("#t-form").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true })); await tick(); await tick(); await tick(); };
    $("#post-contacts [data-try]").click(); pick("input[value=sandbox]"); assert.equal($("#t-connect").hidden, false); assert.equal($("#t-write").hidden, false);
    set("#t-body", '{"name":"Bola Test"}'); assert.match($("#tester .codebox code").textContent, /Bola Test/);
    await submit(); assert.equal(calls.length, 0); assert.equal(w.document.activeElement.id, "t-address"); assert.equal($("#t-address").getAttribute("aria-invalid"), "true");
    set("#t-address", "https://name-8080.app.github.dev"); set("#t-key", "lyd_" + "a".repeat(30)); await submit(); assert.equal(calls.length, 0); assert.match($("#t-confirm-err").textContent, /Tick this/);
    pick("#t-confirm"); set("#t-body", '{"email":"a@example.test"}'); await submit(); assert.equal(calls.length, 0); assert.match($("#t-body-err").textContent, /name: This field is required/);
    set("#t-body", '{"name":"Bola Test"}'); await submit(); assert.equal(calls.length, 1);
    const [url, o] = calls[0]; assert.equal(url, "https://name-8080.app.github.dev/api/v1/contacts"); assert.equal(o.credentials, "omit"); assert.equal(o.method, "POST"); assert.equal(o.body, '{"name":"Bola Test"}');
    const t = $("#t-result").textContent; assert.match(t, /Answer from the sandbox/); assert.match(t, /201 Created/); assert.match(t, /\d+ ms/); assert.match(t, /req-12345678/);
    assert.ok(!$("#tester .codebox code").textContent.includes("aaaa")); $("#t-close").click(); assert.equal($("#t-key").value, ""); assert.equal(w.document.activeElement.dataset.try, "post-contacts");
    assert.equal(w.sessionStorage.length + w.localStorage.length, 0);
    $("#get-contacts [data-try]").click(); pick("input[value=sandbox]"); assert.equal($("#t-write").hidden, true); assert.ok($$("#t-more .field").length); $("#t-close").click();
    const fail = await Tester.send(w.LydiaContracts[0], { path: {}, query: {} }, { origin: "http://127.0.0.1:1", key: "x", fetcher: async () => { throw new TypeError("Failed to fetch"); } }); assert.ok(fail.failed); assert.match(fail.text, /may be stopped/); assert.equal(fail.status, undefined);
    const html = await Tester.send(w.LydiaContracts[0], { path: {}, query: {} }, { origin: "http://127.0.0.1:1", key: "x", fetcher: async () => new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }) }); assert.equal(html.ok, false); assert.match(html.text, /web page/);
  });
  if (process.env.LYDIA_SANDBOX_URL && process.env.LYDIA_BETA_KEY) await test("Try it against a real local sandbox: reads, a write, a wrong key and a missing record", async () => {
    const { w, $, set, pick } = open("api-reference.html", "", { fetcher: require("./browser-fetch.cjs")("https://site.example.test") }), origin = new URL(process.env.LYDIA_SANDBOX_URL).origin, B = process.env.LYDIA_BETA_KEY, Q = process.env.LYDIA_QUICKSTART_KEY;
    const send = async (id, key, before = () => {}) => {
      $(`#${id} [data-try]`).click(); pick("input[value=sandbox]"); set("#t-address", origin); set("#t-key", key); before(); if (!$("#t-write").hidden) pick("#t-confirm");
      $("#t-form").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true })); for (let i = 0; i < 200 && $("#t-result").getAttribute("aria-busy"); i++) await new Promise((r) => setTimeout(r, 25));
      const t = $("#t-result").textContent, row = (k) => [...$("#t-result").querySelectorAll("dt")].find((n) => n.textContent === k)?.nextSibling.textContent; const out = { t, status: row("Status"), time: row("Time"), id: row("Request ID") }; $("#t-close").click(); console.log(`     ${id}: ${out.status}, ${out.time}, request ${out.id}`); return out;
    };
    for (const id of ["get-pipelines", "get-tasks", "get-jobs", "get-visits-due", "get-automations"]) { const r = await send(id, B); assert.match(r.status, /^200/); assert.match(r.time, /^\d+ ms$/); assert.match(r.id, /^[\w.-]{8,}$/); }
    const contacts = await send("get-contacts", Q); assert.match(contacts.status, /^200/); assert.match(contacts.id, /^[\w.-]{8,}$/); assert.match((await send("post-contacts", Q, () => set("#t-body", '{"name":"Try It Check"}'))).status, /^201/);
    assert.match((await send("post-tasks", B, () => set("#t-body", '{"title":"Try it check"}'))).status, /^201/); assert.match((await send("get-pipelines", "lydb_" + "x".repeat(40))).status, /^401/);
    assert.match((await send("get-tasks-id", B)).status, /^404/); assert.match((await send("post-visits-id-complete", B)).status, /^403/);
  });
  assert.deepEqual(problems, []);
  console.log(`PASS: ${results.length} groups`);
  process.exit(0);
})().catch((e) => { console.error(e, problems.slice(0, 3)); process.exit(1); });
