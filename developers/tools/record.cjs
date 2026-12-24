// Turns a probe run into the evidence that the site is built from: the error
// answers and example answers that a sandbox really gave, with record IDs
// replaced by the synthetic ones.
//   node developers/tools/record.cjs probe.json responses.json
"use strict";
const fs = require("node:fs"), path = require("node:path");
const { ops, IDS } = require("./contracts.cjs");
const [ev, resp] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, "utf8")));
const d = (k) => (resp[k] && resp[k].data) || {};
const known = [
  [d("post-contacts").id, "$contact"], [d("post-properties").id, "$property"], [d("post-pipelines").id, "$pipeline"], [d("post-deals").id, "$deal"], [d("post-tasks").id, "$task"],
  [d("post-tickets").id, "$ticket"], [d("post-jobs").id, "$job"], [d("post-quotes").id, "$quote"], [d("post-invoices").id, "$invoice"], [d("get-forms-id").id, "$form"],
  [d("get-automations-id").id, "$automation"], [d("get-automations-runs-run-id").id, "$run"], [d("get-ai-work-id").id, "$work"], [d("get-service-requests-id").id, "$request"],
  [d("post-tasks-id-dependencies").depends_on_task_id, "$othertask"], [((d("post-jobs-id-visits").visits || [])[0] || {}).id, "$visit"], [d("put-tasks-id-assignee").assignee_user_id, "$user"],
];
const map = new Map(known.filter(([k]) => k).map(([k, t]) => [k, IDS[t]]));
let n = 0;
function uuid(u) {
  if (u.startsWith("00000000-")) return u;
  if (!map.has(u)) {
    const h = (++n).toString(16).padStart(4, "0");
    map.set(u, "0000" + h + "-0000-4000-8000-00000000" + h);
  }
  return map.get(u);
}
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
function clean(v) {
  if (Array.isArray(v)) return v.slice(0, 2).map(clean);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]));
  if (typeof v !== "string") return v;
  return v.replace(UUID, uuid).replace(/http:\/\/127\.0\.0\.1:\d+\/\S*/g, "https://receiver.example.test/lydia").replace(/(\d\d:\d\d:\d\d)\.\d+/g, "$1")
    .replace(/\b(refuse|retry|down)@/g, "sam@").replace(/\b(refuse|retry|down) Example/g, "Sam Example");
}
const errors = {};
for (const [id, list] of Object.entries(ev.checks)) {
  const seen = new Map();
  for (const c of list) {
    const m = /^(\w+): ([\s\S]*)$/.exec(c.error);
    if (c.status < 400 || !m) continue;
    const message = m[2].replace(/^(\w+\.\w+: )?(validation failed: )?/, ""), key = c.status + m[1] + message;
    if (!seen.has(key)) seen.set(key, { status: c.status, code: m[1], message, causes: [] });
    seen.get(key).causes.push(c.label);
  }
  errors[id] = [...seen.values()];
}
const rules = ev.cases.map((c) => ({ ...c, message: c.status < 400 ? undefined : clean(c.message) }));
const out = path.join(__dirname, "evidence");
fs.mkdirSync(out, { recursive: true });
const summary = {
  target: "a private local sandbox built from the CRM main branch, with fake data", recorded_at: ev.at,
  examples_as_documented: ev.rows.filter((r) => r.pass).length, operations: ops.length,
  validation_checks: Object.values(ev.checks).flat().length, rule_checks: ev.cases.length, differences: ev.problems.length,
};
fs.writeFileSync(path.join(out, "contract-check.json"), JSON.stringify({ summary, operations: ev.rows.map(({ id, status, ms }) => ({ id, status, ms })), errors, rules }, null, 1) + "\n");
fs.writeFileSync(path.join(out, "responses.json"), JSON.stringify(clean(resp), null, 1) + "\n");
console.log(summary);
