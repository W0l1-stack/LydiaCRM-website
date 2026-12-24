// Checks every contract against a RUNNING SANDBOX with fake data. It never
// runs against production. Keys come from the environment and are not printed.
//
//   LYDIA_SANDBOX_URL=http://127.0.0.1:3901/api/v1 LYDIA_BETA_KEY=… \
//   LYDIA_QUICKSTART_KEY=… LYDIA_FIXTURE=qa-fixture.json \
//   node developers/tools/probe.cjs [--out evidence.json] [--responses responses.json]
"use strict";
const fs = require("node:fs"), { randomBytes } = require("node:crypto");
const { ops, IDS } = require("./contracts.cjs");
const BASE = (process.env.LYDIA_SANDBOX_URL || "").replace(/\/$/, "");
if (!BASE || /lydiacrm\.(duckdns\.org|com)/i.test(BASE)) throw new Error("Set LYDIA_SANDBOX_URL to a sandbox. Production is refused.");
const KEY = { beta: process.env.LYDIA_BETA_KEY, quickstart: process.env.LYDIA_QUICKSTART_KEY };
const fx = JSON.parse(fs.readFileSync(process.env.LYDIA_FIXTURE, "utf8"));
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const by = Object.fromEntries(ops.map((o) => [o.id, o]));
const real = { $user: fx.owner_user_id, $form: fx.form_id, $submission: fx.submission_id, $work: fx.ai_work_id, $automation: fx.automation_id, $run: fx.run_id };
// Each run books its own day, so that repeat runs do not clash with each other.
const DAY = new Date(Date.UTC(2030, 0, 1) + (Date.now() % 1500) * 864e5).toISOString().slice(0, 10);
const sub = (v) => JSON.parse(JSON.stringify(v).replace(/2030-01-16/g, DAY).replace(/"(\$[a-z]+)"/g, (_m, t) => JSON.stringify(real[t] || IDS[t])));

async function send(op, { body, query, path = {} } = {}) {
  let url = op.path.replace("/api/v1", "").replace(/\{(\w+)\}/g, (_m, n) => encodeURIComponent(path[n] || sub(op.pathParams.find((p) => p.name === n).example)));
  const q = new URLSearchParams(Object.entries(query || {}).map(([k, v]) => [k, String(v)])).toString();
  const headers = { Authorization: `Bearer ${KEY[op.stage]}`, "X-Request-Id": "probe-" + randomBytes(6).toString("hex") };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const t = Date.now();
  const r = await fetch(BASE + url + (q ? "?" + q : ""), { method: op.method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* file or plain text */ }
  return { status: r.status, json, text, ms: Date.now() - t, requestId: r.headers.get("x-request-id"), type: r.headers.get("content-type") };
}
const dataOf = (r) => r.json?.data, err = (r) => (r.json?.error ? `${r.json.error.code}: ${r.json.error.message}` : r.text.slice(0, 90));
const rows = [], responses = {}, problems = [];
async function example(oid, capture) {
  const op = by[oid], ex = sub(op.example);
  const r = await send(op, { body: ex.body, query: ex.query });
  const ok = r.status === op.status || (op.binary && r.status === 404) || (oid.endsWith("submission-request") && r.status === 200);
  rows.push({ id: oid, status: r.status, expected: op.status, pass: ok, ms: r.ms, request_id: r.requestId, note: ok ? "" : err(r) });
  if (!ok) problems.push(`${oid}: example answered ${r.status}, contract says ${op.status}: ${err(r)}`);
  responses[oid] = r.json;
  if (capture && ok) capture(dataOf(r));
  return r;
}
const bad = (field) => (field.enum ? "not_a_value" : null);
async function validate(op) {
  const ex = sub(op.example), out = [];
  const no = async (label, args, want = [400]) => { const r = await send(op, args); out.push({ label, status: r.status, error: err(r) }); if (!want.includes(r.status)) problems.push(`${op.id}: ${label} answered ${r.status}, expected ${want}: ${err(r)}`); };
  for (const q of op.query) {
    if (q.enum && !q.lenient) await no(`query ${q.name}=not_a_value`, { query: { ...ex.query, [q.name]: "not_a_value" } });
    if (q.max && !q.lenient && q.type === "integer") await no(`query ${q.name}=${q.max + 1}`, { query: { ...ex.query, [q.name]: q.max + 1 } });
    if (q.type === "uuid") await no(`query ${q.name}=not-a-uuid`, { query: { ...ex.query, [q.name]: "not-a-uuid" } });
    if (q.maxLength) await no(`query ${q.name} too long`, { query: { ...ex.query, [q.name]: "x".repeat(q.maxLength + 1) } });
  }
  for (const b of op.body || []) {
    if (b.required) { const body = { ...ex.body }; delete body[b.name]; await no(`body without ${b.name}`, { body, query: ex.query }, [400, 404]); }
    if (b.enum) await no(`body ${b.name}=not_a_value`, { body: { ...ex.body, [b.name]: "not_a_value" } });
    if (b.maxLength) await no(`body ${b.name} too long`, { body: { ...ex.body, [b.name]: "x".repeat(b.maxLength + 1) } });
    if (b.type === "date-time") await no(`body ${b.name} not a time`, { body: { ...ex.body, [b.name]: "tomorrow" } });
    if (b.type === "integer" && b.max) await no(`body ${b.name}=${b.max + 1}`, { body: { ...ex.body, [b.name]: b.max + 1 } });
  }
  if (op.pathParams.length) await no("unknown record", { body: ex.body, query: ex.query, path: { [op.pathParams[0].name]: "00000000-0000-4000-8000-000000000000" } }, [404]);
  if (op.pathParams.length) await no("malformed ID", { body: ex.body, query: ex.query, path: { [op.pathParams[0].name]: "nope" } }, [400, 404]);
  return out;
}
(async () => {
  const get = (o) => (d) => { real[o] = d.id; };
  await example("post-contacts", get("$contact")); await example("get-contacts"); await example("get-contacts-id"); await example("put-contacts-id"); await example("get-contacts-id-timeline");
  await example("post-properties", get("$property")); await example("get-properties"); await example("put-properties-id"); await example("get-tags");
  await example("post-pipelines", get("$pipeline")); await example("get-pipelines"); await example("get-pipelines-id"); await example("post-deals", get("$deal")); await example("get-deals"); await example("get-deals-id"); await example("put-deals-id"); await example("put-pipelines-id");
  await example("post-tasks", get("$othertask")); await example("post-tasks", get("$task")); rows.splice(rows.findIndex((r) => r.id === "post-tasks"), 1);
  await example("get-tasks"); await example("get-tasks-id"); await example("put-tasks-id"); await example("put-tasks-id-assignee"); await example("post-tasks-id-dependencies"); await example("get-tasks-id-dependencies"); await example("put-tasks-id-status");
  await example("get-action-center"); await example("get-ai-work"); await example("get-ai-work-history"); await example("get-ai-work-id");
  await example("post-forms-id-submissions-submission-request", get("$request")); await example("get-service-requests"); await example("get-service-requests-id"); await example("put-service-requests-id");
  await example("post-tickets", get("$ticket")); await example("get-tickets"); await example("get-tickets-id"); await example("patch-tickets-id");
  await example("get-forms"); await example("get-forms-id"); await example("get-forms-id-submissions"); await example("get-appointment-types"); await example("get-appointments");
  await example("post-jobs", get("$job")); await example("get-jobs"); await example("get-jobs-id"); await example("put-jobs-id"); await example("get-jobs-id-dispatch-eligibility");
  await example("post-jobs-id-visits", (d) => { real.$visit = d.visits[0].id; }); await example("get-visits-unassigned"); await example("get-visits-due"); await example("put-visits-id"); await example("post-visits-id-complete"); await example("put-visits-id-notes");
  await example("post-quotes", get("$quote")); await example("get-quotes"); await example("get-quotes-id"); await example("put-quotes-id"); await example("get-quotes-id-acceptance-evidence");
  await example("post-invoices", get("$invoice")); await example("get-invoices"); await example("get-invoices-id"); await example("put-invoices-id");
  const keep = { $job: real.$job, $visit: real.$visit };
  await example("get-jobs-ready-to-invoice", (d) => { const j = d.customers?.[0]?.jobs?.[0], i = j?.items?.[0]; if (i) Object.assign(real, { $job: j.job_id, $item: i.item_id, $visit: i.visit_id }); });
  await example("post-jobs-ready-to-invoice-generate"); Object.assign(real, keep);
  await example("get-automations"); await example("get-automations-id"); await example("get-automations-id-runs", (d) => { const l = Array.isArray(d) ? d : d.runs || []; if (l[0]) real.$run = l[0].id || l[0].run_id; }); await example("get-automations-runs-run-id");
  // Example answers for the docs: a page with something in it, where the
  // documented filter matched nothing in this small workspace.
  for (const [oid, args] of Object.entries({ "get-contacts": { limit: 1 }, "get-contacts-id-timeline": { limit: 2 }, "get-tasks": { limit: 1 }, "get-jobs": { limit: 1 }, "get-quotes": { limit: 1 }, "get-invoices": { limit: 1 } })) responses[oid] = (await send(by[oid], { query: args })).json;
  const checks = {};
  for (const op of ops) if (!op.refusal) checks[op.id] = await validate(op);
  // Rules that need a particular record or value, with the exact answer.
  const Z = "00000000-0000-4000-8000-000000000000", cases = [];
  const rule = async (oid, label, args, status, code) => { const op = by[oid], ex = sub(op.example); const r = await send(op, { body: op.body ? { ...ex.body, ...args.body } : undefined, query: args.query || ex.query, path: args.path }); const got = r.json?.error?.code || ""; cases.push({ id: oid, label, status: r.status, code: got, message: r.json?.error?.message || JSON.stringify(dataOf(r)).slice(0, 80) }); if (r.status !== status || (code && got !== code)) problems.push(`${oid}: ${label} answered ${r.status} ${err(r)}, expected ${status} ${code || ""}`); return r; };
  await rule("get-properties", "no owner in the query", { query: {} }, 400, "validation_error");
  await rule("post-properties", "two owners", { body: { organization_id: Z } }, 400, "validation_error");
  await rule("post-properties", "latitude without longitude", { body: { latitude: 30 } }, 400, "validation_error");
  await rule("post-deals", "stage from another pipeline", { body: { stage_id: "nope" } }, 400, "validation_error");
  await rule("put-tasks-id-assignee", "not a team member", { body: { assignee_user_id: Z } }, 400, "validation_error");
  await rule("post-tasks-id-dependencies", "itself", { body: { depends_on_task_id: real.$task } }, 400, "validation_error");
  await rule("post-tasks-id-dependencies", "already there", {}, 409, "conflict");
  await rule("put-tasks-id-status", "done while it waits on another task", { body: { status: "done" } }, 409, "waiting_on_tasks");
  await rule("put-tasks-id-status", "cancelled", { body: { status: "cancelled" } }, 200);
  await rule("put-tasks-id-status", "a cancelled task cannot reopen", { body: { status: "open" } }, 409, "invalid_transition");
  await rule("post-jobs", "no contact", { body: { contact_id: Z } }, 404, "not_found");
  await rule("post-jobs", "first use of an external reference", { body: { external_source: "shop", external_ref: "order-" + real.$job.slice(0, 8) } }, 201);
  await rule("post-jobs", "external reference already used", { body: { external_source: "shop", external_ref: "order-" + real.$job.slice(0, 8) } }, 409);
  await rule("post-jobs-id-visits", "no one to do it", { body: { assigned_to: undefined } }, 400, "validation_error");
  await rule("post-jobs-id-visits", "ends before it starts", { body: { ends_at: DAY + "T08:00:00Z" } }, 400, "validation_error");
  await rule("post-jobs-id-visits", "ongoing series", { body: { repeat: { every: "week", ongoing: true } } }, 403, "forbidden");
  const clash = await rule("post-jobs-id-visits", "someone is already booked", { body: { starts_at: DAY + "T13:15:00Z", ends_at: DAY + "T13:45:00Z" } }, 200);
  if (dataOf(clash)?.saved !== false || !dataOf(clash)?.clashes?.length) problems.push("a clash was expected to answer saved: false");
  responses["post-jobs-id-visits:clash"] = clash.json;
  await rule("put-visits-id", "reschedule_reason from a key", { body: { reschedule_reason: "customer" } }, 403, "forbidden");
  await rule("get-jobs", "a money filter", { query: { payment_status: "unpaid" } }, 403, "forbidden");
  await rule("post-quotes", "request_id from a key", { body: { request_id: Z } }, 403, "forbidden");
  await rule("post-invoices", "due_date is not a date", { body: { due_date: "soon" } }, 400, "validation_error");
  await rule("post-invoices", "two kinds of tax", { body: { tax_rate_id: Z, tax_percent: 5 } }, 400, "validation_error");
  await rule("get-automations-id-runs", "bad date", { query: { from: "soon" } }, 400, "invalid_date");
  await rule("get-automations-id-runs", "bad cursor", { query: { cursor: "nope" } }, 400, "invalid_cursor");
  await rule("post-forms-id-submissions-submission-request", "unknown field", { body: { priority: "high" } }, 400);
  await rule("post-forms-id-submissions-submission-request", "repeat", {}, 200);
  const wrong = async (label, key, op, status) => { const save = KEY[op.stage]; KEY[op.stage] = key; const r = await send(op, {}); KEY[op.stage] = save; cases.push({ id: op.id, label, status: r.status, code: r.json?.error?.code, message: r.json?.error?.message }); if (r.status !== status) problems.push(`${label}: ${r.status}`); };
  await wrong("Quick Start key on a Beta call", KEY.quickstart, by["get-pipelines"], 403); await wrong("Beta key on a Quick Start call", KEY.beta, by["get-contacts"], 403); await wrong("made-up key", "lydb_" + "x".repeat(40), by["get-pipelines"], 401);
  const missing = ops.filter((o) => !rows.some((r) => r.id === o.id)).map((o) => o.id); if (missing.length) problems.push("not run: " + missing);
  console.log(`${rows.filter((r) => r.pass).length}/${ops.length} examples as documented; ${Object.values(checks).flat().length} validation checks; ${cases.length} rule checks; ${problems.length} differences`);
  problems.forEach((p) => console.log(" - " + p));
  if (arg("--out")) fs.writeFileSync(arg("--out"), JSON.stringify({ target: "local sandbox", at: new Date().toISOString(), rows, checks, cases, problems }, null, 1));
  if (arg("--responses")) fs.writeFileSync(arg("--responses"), JSON.stringify(responses, null, 1));
})().catch((x) => { console.error(x); process.exitCode = 1; });
