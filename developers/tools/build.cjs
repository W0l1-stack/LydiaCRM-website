// Builds the Developers pages, the search index, the contract data that
// the browser uses, and the OpenAPI file, all from contracts.cjs, the recorded
// evidence and pages.cjs. No dependencies.
//
//   node developers/tools/build.cjs          write the files
//   node developers/tools/build.cjs --check  fail if a file is out of date
"use strict";
const fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");
const { IDS, ops, COMMON_ERRORS, families, groups, about } = require("./contracts.cjs");
const evidence = require("./evidence/contract-check.json"), answers = require("./evidence/responses.json");
const Samples = require("../api-samples.js");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const code = (s) => `<code>${esc(s)}</code>`;
const fill = (v) => (typeof v === "string" ? IDS[v] || v : Array.isArray(v) ? v.map(fill) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)])) : v);
const pretty = (v) => JSON.stringify(v, null, 2);

// ------------------------------------------------------- browser contracts
const contracts = ops.map((o) => ({
  id: o.id, method: o.method, path: o.path, title: o.title, stage: o.stage, scope: o.scope, status: o.status,
  ...(o.binary && { binary: true }), ...(o.refusal && { refusal: true }),
  pathParams: o.pathParams.map(({ example, ...p }) => p), query: o.query, body: o.method === "GET" ? null : o.body,
  example: { path: Object.fromEntries(o.pathParams.map((p) => [p.name, fill(p.example)])), query: fill(o.example.query || {}), body: fill(o.example.body) },
}));
const byId = new Map(contracts.map((c) => [c.id, c]));

// ---------------------------------------------------------------- parts
// The reading pages, in the order of the menu, and what the menu calls each group.
const GROUPS = [["Get started", [["index.html", "Home"], ["quickstart.html", "Quick Start"], ["sandbox.html", "Sandbox"]]], ["API", [["api-reference.html", "API Reference"], ["beta.html", "Beta"]]], ["Webhooks", [["incoming-webhooks.html", "Incoming Webhooks"], ["outgoing-webhooks.html", "Outgoing Webhooks"]]]];
// The one address of the API, for live and practice workspaces alike.
const API = "https://lydiacrm.duckdns.org";
const X = '<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>', BARS = '<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6.5h16M4 12h16M4 17.500h16"/></svg>';
// Line icons for the lists of pages. The words beside them say the same.
const line = (d) => `<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const IN = line('<path d="M12 3v11M7.8 10 12 14.2 16.2 10M4 15v3.5A2.5 2.5 0 0 0 6.5 21h11a2.500 2.500 0 0 0 2.500-2.500V15"/>'), OUT = line('<path d="M20.5 3.5 10.6 13.400M20.500 3.500l-6.200 17-3.700-7.100-7.100-3.700z"/>'), FLASK = line('<path d="M9.500 3h5M10.500 3v6.200L5.200 18a2 2 0 0 0 1.700 3h10.200a2 2 0 0 0 1.700-3l-5.300-8.800V3"/>'), SPARK = line('<path d="M12 3.500l2 5.500 5.500 2-5.500 2-2 5.500-2-5.500-5.500-2 5.500-2z"/>');
const ICONS = {
  "index.html": line('<path d="M4 10.500 12 4l8 6.500V19a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM9.500 20.500V14h5v6.500"/>'), "quickstart.html": line('<path d="M13 3 5 13.500h6L10.500 21 19 10.500h-6z"/>'), "sandbox.html": FLASK, "api-reference.html": line('<path d="M8.500 7 3.500 12l5 5M15.500 7l5 5-5 5M13.500 5l-3 14"/>'), "beta.html": SPARK, "incoming-webhooks.html": IN, "outgoing-webhooks.html": OUT,
  overview: line('<rect x="4" y="4" width="7" height="7" rx="1.800"/><rect x="13" y="4" width="7" height="7" rx="1.800"/><rect x="4" y="13" width="7" height="7" rx="1.800"/><rect x="13" y="13" width="7" height="7" rx="1.800"/>'), keys: line('<circle cx="8" cy="15.500" r="4.500"/><path d="m11.300 12.200 8.200-8.200M16.200 7.300l2.800 2.800"/>'), incoming: IN, outgoing: OUT, beta: SPARK, activity: line('<path d="M3.500 12h4l3-7.500 4 15 2.500-7.500h3.500"/>'), account: line('<circle cx="12" cy="8.500" r="3.700"/><path d="M4.800 20c.9-3.800 3.700-5.500 7.200-5.500s6.300 1.700 7.200 5.500"/>'),
};
const PAGES = GROUPS.flatMap(([, list]) => list);
// Pages about a person's own account. They are not in the search index's guides.
const ACCOUNT_PAGES = ["signin.html", "signup.html", "dashboard.html", "manage.html"];
const VIEWS = [["overview", "Overview"], ["keys", "API keys"], ["incoming", "Incoming webhooks"], ["outgoing", "Outgoing webhooks"], ["beta", "Beta"], ["activity", "Activity"], ["account", "Account"]];
const verb = (m) => `<span class="verb ${m.toLowerCase()}">${m}</span>`;
const stagePill = (o) => (o.refusal ? '<span class="pill stop">Team member only</span>' : o.stage === "beta" ? '<span class="pill beta">Beta</span>' : '<span class="pill live">Quick Start</span>');
const codebox = (name, text, { label = name, attrs = "", templates = "" } = {}) => `<div class="codebox"${attrs}><div class="codebar"><span class="name">${esc(name)}</span><span class="said" role="status"></span><button type="button" data-copy>Copy</button></div><pre tabindex="0" aria-label="${esc(label)}"><code>${esc(text)}</code></pre>${templates}</div>`;
const sample = (id, name = "Request") => codebox(name, Samples.build(byId.get(id), "curl", byId.get(id).example), { label: "Code sample", attrs: ` data-sample="${id}"` });
// A sample for a page that does not load every contract.
const looseSample = (contract, name = "Request") => codebox(name, Samples.build(contract, "curl", contract.example), { label: "Code sample", attrs: ` data-sample="custom" data-contract="${esc(JSON.stringify(contract))}"` });
const languages = (name, byLang) => codebox(name, byLang.curl, { label: name, attrs: " data-languages", templates: Object.entries(byLang).map(([k, v]) => `<template data-lang="${k}">${esc(v)}</template>`).join("") });
const crumbs = (...items) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([label, href]) => (href ? `<li><a href="${href}">${esc(label)}</a></li>` : `<li aria-current="page">${esc(label)}</li>`)).join("")}</ol></nav>`;
const note = (html, kind = "") => `<div class="note${kind ? " " + kind : ""}">${html}</div>`;
const table = (caption, heads, rows, cls = "") => `<table${cls && ` class="${cls}"`}><caption>${caption}</caption><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-label="${heads[i]}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

// ---------------------------------------------------------------- fields
function describe(f) {
  const more = [];
  if (f.enum) more.push((f.multi ? "Accepts one or more, separated by commas: " : "Accepts ") + f.enum.map(code).join(", ") + ".");
  if (f.default !== undefined && f.default !== "") more.push("Default " + code(f.default) + ".");
  if (f.min !== undefined && f.max !== undefined) more.push(`${f.min} to ${f.max}.`); else if (f.min !== undefined) more.push(`${f.min} or more.`); else if (f.max !== undefined) more.push(`${f.max} or less.`);
  if (f.minLength) more.push(`${f.minLength} characters or more.`);
  if (f.maxLength) more.push(`Up to ${f.maxLength} characters.`);
  if (f.nullable) more.push("Accepts null.");
  return esc(f.description) + (more.length ? `<span class="values">${more.join(" ")}</span>` : "");
}
const rowsOf = (fields, prefix = "") => fields.flatMap((f) => [
  [`${code(prefix + f.name).replace(/\[\]\./g, "[].<wbr>")} <span class="${f.required ? "req" : "opt"}">${f.required ? "required" : "optional"}</span>`, `<span class="type">${esc(f.type)}</span>`, describe(f)],
  ...(f.items ? rowsOf(f.items, prefix + f.name + (f.type === "object" ? "." : "[].")) : []),
]);
const fieldTable = (caption, fields) => table(caption, ["Name", "Type", "Details"], rowsOf(fields), "fields");

// ---------------------------------------------------------------- errors
// Messages that the sandbox really answered come first; a rule written by hand
// stays when the checks did not trigger it.
function fixFor(cause, message) {
  const [, where, field, what] = cause.match(/^(body|query|path) ([\w.[\]]+)(.*)$/) || cause.match(/^(body|query|path) without ([\w.[\]]+)()$/) || [];
  if (/go together$/.test(message)) return "Send both or leave both out, and keep each one inside its limit.";
  if (/^\w+ without /.test(cause)) return `Send ${cause.replace(/^\w+ without /, "")}.`;
  if (cause === "unknown record") return "Check the ID. A record in another workspace, or in a branch that the key cannot reach, also answers 404.";
  if (cause === "malformed ID") return "Send the full ID, with its dashes.";
  if (/too long$/.test(cause)) return `Shorten ${field}.`;
  if (/not a time$/.test(cause)) return `Send ${field} as a time with a zone, such as 2030-01-16T09:00:00Z.`;
  if (/=not_a_value$/.test(cause)) return `Use a value listed for ${field}.`;
  if (/=not-a-uuid$/.test(cause)) return `Send ${field} as a full ID.`;
  if (/=\d+$/.test(cause)) return `Keep ${field} inside its range.`;
  return what || where ? `Correct ${field}.` : "Correct the request. " + message;
}
function errorsOf(o) {
  const rows = [], seen = new Set();
  const add = (status, codeName, message, fix) => { const k = status + codeName + message; if (!seen.has(k)) { seen.add(k); rows.push({ status, code: codeName, message, fix }); } };
  const observed = evidence.errors[o.id] || [], written = (x) => o.errors.find((r) => r.status === x.status && r.code === x.code && r.message === x.message);
  for (const x of observed) add(x.status, x.code, x.message.replace(/not_a_value/g, "…"), written(x)?.fix || [...new Set(x.causes.map((c) => fixFor(c, x.message)))].slice(0, 2).join(" "));
  const statuses = new Set(observed.map((x) => x.status + x.code));
  for (const x of o.errors) if (x.keep || !statuses.has(x.status + x.code)) add(x.status, x.code, x.message, x.fix);
  if (o.method !== "GET" && !o.refusal) add(400, "bad_request", "invalid JSON body", "Send valid JSON with Content-Type: application/json.");
  const own = rows.sort((a, b) => a.status - b.status), common = [];
  const shared = [...COMMON_ERRORS[o.stage].filter((x) => !(o.refusal && x.status === 403)), ...(o.method === "GET" ? [] : COMMON_ERRORS.write), ...COMMON_ERRORS.all];
  for (const x of shared) common.push(x);
  return { own, common };
}
// What something is for, first on every page and every call.
const aboutBox = (rows) => `<dl class="about">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
const errorTable = (caption, list) => table(caption, ["Status and code", "Message", "How to fix it"], list.map((x) => [`<b>${x.status}</b> ${code(x.code)}`, esc(x.message), esc(x.fix)]));

// ---------------------------------------------------------------- one call
function article(o) {
  const c = byId.get(o.id), answer = answers[o.id], { own, common } = errorsOf(o);
  const headers = [
    ["Authorization", true, "string", `Bearer, a space, then ${o.stage === "beta" ? "a Beta key, which starts with <code>lydb_</code>" : "a Quick Start key, which starts with <code>lyd_</code>"}.`],
    ...(c.body ? [["Content-Type", true, "string", "<code>application/json</code>"]] : []),
    ...(o.stage === "beta" ? [["X-Request-Id", false, "string", "Your own ID for this request, 8 to 64 letters, digits, dots, dashes or underscores. The answer carries it back. Leave it out and the answer brings a new one."]] : []),
  ];
  const answerName = o.binary ? "Example answer" : `Example answer · ${o.status}`;
  return `<article class="op" id="${o.id}" aria-labelledby="t-${o.id}">
<div class="text">
${crumbs(["Developers", "index.html"], ["API Reference", "#operations"], [o.family, "#module-" + (families.indexOf(o.family) + 1)], [o.title])}
<header><h2 class="op-title" id="t-${o.id}">${esc(o.title)}</h2>
<div class="route">${verb(o.method)}<code>${esc(o.path)}</code><span class="said" role="status"></span><button type="button" class="btn quiet small" data-copy aria-label="Copy path">Copy</button><button type="button" class="btn small" data-try="${o.id}" hidden>Try it</button></div></header>
${aboutBox([["Purpose", esc(o.purpose)], ["When to use it", esc(o.use)], ["How it works", esc(o.how)]])}
<dl class="facts"><dt>Status</dt><dd>${stagePill(o)}</dd><dt>Version</dt><dd>v1</dd><dt>Key permission</dt><dd>${code(o.scope)}</dd><dt>Success</dt><dd>${o.refusal ? "None for an API key. A signed-in team member gets 200." : `${o.status} ${o.status === 201 ? "Created" : "OK"}`}</dd></dl>
${o.refusal ? note(`<p><b>An API key always gets 403 here, on purpose.</b> ${esc(o.notes[0].replace(/^An API key always gets 403[^.]*\. /, ""))}</p>`, "warn") : ""}
${(o.refusal ? o.notes.slice(1) : o.notes).length ? `<h3>Good to know</h3><ul>${(o.refusal ? o.notes.slice(1) : o.notes).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
<h3>Headers</h3>${table("Headers to send", ["Name", "Type", "Details"], headers.map(([n, r, t, d]) => [`${code(n)} <span class="${r ? "req" : "opt"}">${r ? "required" : "optional"}</span>`, `<span class="type">${t}</span>`, d]), "fields")}
${o.pathParams.length ? `<h3>Path parameters</h3>${fieldTable("Values in the address", o.pathParams)}` : ""}
${o.query.length ? `<h3>Query parameters</h3>${fieldTable("Values after the question mark", o.query)}` : ""}
${c.body ? `<h3>Body</h3>${o.body.length ? fieldTable("JSON fields", o.body) : `<p>Send an empty JSON object: <code>{}</code>.</p>`}` : ""}
<h3>Errors</h3><p>Go by <code>error.code</code> in your program. The message is for people, and its wording can change.</p>
${own.length ? errorTable("Errors of this call", own) : ""}
<details><summary>Errors that every call can answer</summary>${errorTable("Shared errors", common)}</details>
</div>
<div class="samples">${sample(o.id)}
${codebox(answerName, answer ? pretty(answer) : "The file itself, with its own Content-Type.", { label: "Example answer" })}
<p class="muted">Example data. The IDs and names are made up.</p>
</div>
</article>`;
}

// ---------------------------------------------------------------- shell
function page(file, { title, description, body, scripts = [], after = [], csp = {}, sideExtra = "", wide = false, noindex = false, frame = "docs" }) {
  // Every page may ask the CRM who is signed in, and only that one address.
  const { "connect-src": more, ...rest } = csp;
  const policy = { "default-src": "'self'", "script-src": "'self'", "style-src": "'self'", "img-src": "'self' data:", "connect-src": more ? `${API} ${more}` : API, "form-action": "'none'", "object-src": "'none'", "base-uri": "'none'", ...rest };
  const link = ([f, label]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ""}>${ICONS[f]}${label}</a>`;
  const docs = `<nav aria-label="Developer documentation">${GROUPS.map(([name, list]) => `<h2>${name}</h2>${list.map(link).join("")}`).join("")}</nav>`;
  // Beside the dashboard's own parts, the guides say that they are guides.
  const guides = `<nav aria-label="Developer documentation"><h2>Guides</h2>${GROUPS.flatMap(([, list]) => list).map(([f, label]) => `<a href="${f}">${ICONS[f]}${/webhooks|^Beta|^Sandbox/i.test(label) ? label.replace("Webhooks", "webhooks") + " guide" : label}</a>`).join("")}</nav>`;
  const views = VIEWS.map(([id, label]) => `<a href="#${id}" data-view="${id}">${ICONS[id]}${label}</a>`).join("");
  // On a phone: three tabs, and the rest behind three dots.
  const tab = ([id, label]) => `<a href="#${id}" data-view="${id}">${ICONS[id]}${label}</a>`, inTabs = ["overview", "keys", "activity"];
  const tabs = `${VIEWS.filter(([id]) => inTabs.includes(id)).map(tab).join("")}<div class="dot-box"><button type="button" class="dots" aria-haspopup="true" aria-expanded="false" aria-label="Webhooks, Beta and account"></button><div class="dot-list" hidden>${VIEWS.filter(([id]) => !inTabs.includes(id)).map(tab).join("")}</div></div>`;
  const side = frame === "dashboard" ? `<nav aria-label="Dashboard"><h2>Your workspace</h2>${views}</nav>${guides}` : `<a class="to-dash" href="dashboard.html" data-account>Dashboard</a>${docs}${sideExtra}`;
  const main = `<main class="content${wide || frame !== "docs" ? "" : " prose-page"}" id="main" tabindex="-1">\n${body}\n</main>`;
  const middle = frame === "door" ? `<div class="door">${main}</div>` : `<div class="shell"><div class="side" id="side"><div class="side-head"><b>Menu</b><button type="button" class="btn plain icon-btn" data-close-menu aria-label="Close menu">${X}</button></div>${side}</div>\n${frame === "dashboard" ? `<div class="dash-main"><nav class="strip" aria-label="Dashboard sections">${tabs}</nav>${main}</div>` : main}</div>`;
  const menu = frame === "door" ? "" : '<button type="button" class="btn plain icon-btn menu" aria-expanded="false" aria-controls="side" aria-label="Menu">' + BARS + "</button>";
  return `<!doctype html>
<!-- Built by tools/build.cjs. Edit tools/pages.cjs or tools/contracts.cjs, then build again. -->
<html lang="en" class="no-js"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer">${noindex ? '<meta name="robots" content="noindex">' : ""}<meta http-equiv="Content-Security-Policy" content="${Object.entries(policy).map(([k, v]) => k + " " + v).join("; ")}"><meta name="description" content="${esc(description)}"><title>${esc(title)} · LydiaCRM Developers</title><link rel="preconnect" href="${API}"><link rel="preload" href="geist.woff2?v=1" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="portal.css"></head>
<body><a class="skip" href="#main">Skip to content</a>
<header class="top">${menu}<a class="brand" href="index.html"><img src="logo.webp" alt="LydiaCRM" width="104" height="31"><span>Developers</span></a><span class="grow"></span><button type="button" class="btn plain small find-btn" data-find hidden>Search</button><a class="help" href="../docs.html">Help Centre</a><span id="session" class="account" data-is="out"><a class="btn plain small" href="signin.html" data-account>Sign in</a><a class="btn small join" href="signup.html" data-account>Create account</a></span></header>
${middle}
<footer class="foot"><div class="foot-in">${GROUPS.map(([name, list]) => `<div><b>${name}</b>${list.map(([f, label]) => `<a href="${f}">${label}</a>`).join("")}</div>`).join("")}<div><b>LydiaCRM</b><a href="../index.html">LydiaCRM home</a><a href="../docs.html">Help Centre</a><a href="../security.html">Security</a><a href="../privacy.html">Privacy</a></div><p>© LydiaCRM</p></div></footer>
<dialog id="finder" aria-label="Search the Developers pages"><div class="finder"><label for="finder-input">Search guides and API calls</label><input id="finder-input" type="search" autocomplete="off" placeholder="For example: create a contact"><p role="status" class="muted"></p><ul></ul><form method="dialog"><button class="btn quiet small">Close</button></form></div></dialog>
${["portal-index.js", ...scripts, "portal.js", "account.js", ...after].map((s) => `<script src="${s}"></script>`).join("")}</body></html>
`;
}

const ctx = { esc, code, codebox, sample, looseSample, languages, crumbs, note, table, verb, stagePill, pretty, fieldTable, errorTable, aboutBox, article, ops, families, groups, about, contracts, byId, answers, evidence, Samples, IDS, X, API };
const defs = require("./pages.cjs")(ctx);

// ---------------------------------------------------------------- search
const plain = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const index = [];
for (const [file, label] of PAGES) {
  index.push([label, defs[file].description, file]);
  if (file !== "api-reference.html") for (const m of defs[file].body.matchAll(/<h2 id="([\w-]+)">([\s\S]*?)<\/h2>/g)) index.push([plain(m[2]), label, `${file}#${m[1]}`]);
}
index.push(["Sign in", "Your account", "signin.html"], ["Create a developer account", "Your account", "signup.html"], ["API address", "The address that every call starts with · base URL", "sandbox.html#address"], ["Create, rotate or revoke a key", "Dashboard · API keys · manage", "dashboard.html#keys"], ["Turn Beta on or off", "Dashboard · opt in · opt out", "dashboard.html#beta"], ["Turn on two-step sign-in", "Dashboard · MFA · authenticator", "dashboard.html#security"], ["See who changed a key or a webhook", "Dashboard · Activity", "dashboard.html#activity"], ["How your account and keys are protected", "Quick Start", "quickstart.html#account"]);
for (const o of ops) index.push([o.title, `${o.method} ${o.path} · ${o.stage === "beta" ? "Beta" : "Quick Start"} · ${o.purpose}`, "api-reference.html#" + o.id]);

// ---------------------------------------------------------------- OpenAPI
function schema(f) {
  const s = {};
  const list = f.type.endsWith("[]");
  if (f.type === "array") { s.type = "array"; s.items = objectSchema(f.items); if (f.required) s.minItems = 1; }
  else if (list) { s.type = "array"; s.items = schema({ type: f.type.slice(0, -2), description: "" }); }
  else if (f.type === "object") Object.assign(s, f.items ? objectSchema(f.items) : { type: "object" });
  else if (["uuid", "date", "date-time"].includes(f.type)) { s.type = "string"; s.format = f.type; }
  else s.type = f.type;
  if (f.multi && f.enum) s.description = "One or more of: " + f.enum.join(", ") + ". Separate them with commas."; else if (f.enum) s.enum = f.enum;
  if (f.description && !s.description) s.description = f.description;
  // A lenient range is a server default, not a rule that rejects the call.
  if (!f.lenient) { if (f.min !== undefined) s.minimum = f.min; if (f.max !== undefined) s.maximum = f.max; }
  for (const k of ["maxLength", "minLength"]) if (f[k] !== undefined) s[k] = f[k];
  if (f.default !== undefined && f.default !== "") s.default = f.default;
  if (f.nullable) s.nullable = true;
  return s;
}
function objectSchema(fields) { const required = fields.filter((f) => f.required).map((f) => f.name); return { type: "object", properties: Object.fromEntries(fields.map((f) => [f.name, schema(f)])), ...(required.length && { required }) }; }
function openapi() {
  const paths = {};
  for (const o of ops) {
    const c = byId.get(o.id), { own, common } = errorsOf(o), errors = {};
    for (const x of [...own, ...common]) if (x.status !== o.status || o.refusal) (errors[x.status] ||= []).push(`${x.code}: ${x.message}`);
    const responses = {};
    if (!o.refusal) responses[o.status] = { description: "Success", content: o.binary ? { "application/octet-stream": { schema: { type: "string", format: "binary" } } } : { "application/json": { schema: { $ref: "#/components/schemas/Answer" }, example: answers[o.id] } } };
    for (const [status, list] of Object.entries(errors)) responses[status] = { description: [...new Set(list)].join("; "), content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } };
    (paths[o.path] ||= {})[o.method.toLowerCase()] = {
      operationId: o.id, summary: o.title, description: [o.purpose, o.how, `When to use it: ${o.use}`, ...o.notes].join("\n\n"), tags: [o.family], "x-lydia-status": o.refusal ? "team-member-only" : o.stage, "x-lydia-scope": o.scope,
      security: [{ [o.stage === "beta" ? "BetaKey" : "QuickStartKey"]: [] }],
      ...((o.pathParams.length || o.query.length) && { parameters: [...o.pathParams.map((p) => ({ name: p.name, in: "path", required: true, schema: schema(p), example: c.example.path[p.name] })), ...o.query.map((q) => ({ name: q.name, in: "query", required: q.required, schema: schema(q) }))] }),
      ...(c.body && { requestBody: { required: true, content: { "application/json": { schema: objectSchema(o.body), example: c.example.body } } } }),
      responses,
    };
  }
  return { openapi: "3.0.3", info: { title: "LydiaCRM API", version: "1.0.0", description: "Four Quick Start operations and 64 Beta operations. Beta works in a workspace whose owner or admin has opted in, with a Beta key. Built from the same contracts as the reference pages." }, servers: [{ url: "https://{workspace}", description: "The address where you sign in to LydiaCRM.", variables: { workspace: { default: "workspace.example.test" } } }], tags: families.map((name) => ({ name, description: `${about[name].purpose} ${about[name].how}` })), paths, components: { securitySchemes: { QuickStartKey: { type: "http", scheme: "bearer", description: "A key that starts with lyd_." }, BetaKey: { type: "http", scheme: "bearer", description: "A key that starts with lydb_." } }, schemas: { Answer: { type: "object", required: ["data", "error", "meta"], properties: { data: { nullable: true }, error: { nullable: true }, meta: { type: "object", nullable: true } } }, Error: { type: "object", properties: { data: { nullable: true }, error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" } } }, meta: { nullable: true } } } } } };
}

// ---------------------------------------------------------------- write
const js = (name, value) => `// Built by tools/build.cjs from tools/contracts.cjs. Do not edit.\nwindow.${name} = ${JSON.stringify(value)};\n`;
const files = {
  "api-contracts.js": js("LydiaContracts", contracts), "api-answers.js": js("LydiaAnswers", Object.fromEntries(ops.filter((o) => answers[o.id]).map((o) => [o.id, answers[o.id]]))), "portal-index.js": js("LydiaIndex", index) + `window.LydiaGroups = ${JSON.stringify(groups)};\n`, "lydiacrm-openapi.json": pretty(openapi()) + "\n",
  ...Object.fromEntries([...PAGES.map(([f]) => f), ...ACCOUNT_PAGES].map((f) => [f, page(f, defs[f]).replace(/\n{2,}/g, "\n")])),
};
// Scripts, the stylesheet and the logo carry a version made from their content,
// so a browser can keep them for good and still gets a changed one at once.
// manage.js stays plain: the server's own checks look for that exact line.
const version = (f) => require("node:crypto").createHash("sha256").update(files[f] ?? fs.readFileSync(path.join(root, f))).digest("hex").slice(0, 10);
for (const f of Object.keys(files)) if (f.endsWith(".html")) files[f] = files[f].replace(/(src|href)="([\w-]+\.(?:js|css|webp))"/g, (all, attr, name) => (name === "manage.js" ? all : `${attr}="${name}?v=${version(name)}"`));
let stale = 0;
for (const [f, text] of Object.entries(files)) {
  const target = path.join(root, f);
  if (process.argv.includes("--check")) { if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== text) { console.error("Out of date: " + f); stale++; } } else fs.writeFileSync(target, text);
}
if (stale) process.exitCode = 1; else console.log(process.argv.includes("--check") ? "PASS: every built file is up to date" : `Built ${Object.keys(files).length} files, ${ops.length} operations`);
