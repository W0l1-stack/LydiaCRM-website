// Code samples. Run: node developers/tests/samples.test.cjs
//
// Always: builds all 68 x 7 samples and checks the syntax with each language's
// own parser (a language that is not installed is reported, not passed).
// With LYDIA_SANDBOX_URL, LYDIA_BETA_KEY and LYDIA_QUICKSTART_KEY set: runs
// read, write and error samples in all seven languages against that sandbox.
"use strict";
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), assert = require("node:assert/strict");
const { spawnSync, spawn } = require("node:child_process");
const { ops, IDS } = require("../tools/contracts.cjs");
const S = require("../api-samples.js");
const resolve = (v) => JSON.parse(JSON.stringify(v).replace(/"(\$[a-z]+)"/g, (_m, t) => JSON.stringify(IDS[t])));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lydia-samples-"));
const has = (bin) => spawnSync("sh", ["-c", `command -v ${bin}`]).status === 0;
const ext = { curl: "sh", python: "py", node: "mjs", php: "php", go: "go", java: "java", ruby: "rb" };
const input = (op) => ({ path: Object.fromEntries(op.pathParams.map((p) => [p.name, resolve(p.example)])), ...resolve(op.example) });

function syntax() {
  const files = {};
  for (const [lang] of S.LANGUAGES) {
    fs.mkdirSync(path.join(dir, lang)); files[lang] = [];
    for (const op of ops) {
      const code = S.build(op, lang, input(op));
      assert.ok(code.includes("LYDIA_BASE_URL") && code.includes(op.stage === "beta" ? "LYDIA_BETA_KEY" : "LYDIA_API_KEY"), `${op.id} ${lang}: credentials come from the environment`);
      assert.doesNotMatch(code, /lydb?_[A-Za-z0-9]{8}|undefined|\$contact|\{id\}/, `${op.id} ${lang}`);
      if (op.method === "GET") assert.doesNotMatch(code, /Content-Type/, `${op.id} ${lang}: a GET has no body`);
      else if (op.body) assert.match(code, /Content-Type|json=/, `${op.id} ${lang}: a body names its type`);
      if (op.stage === "beta") assert.match(code, /workspace opts in|always gets 403/, `${op.id} ${lang}`);
      const file = path.join(dir, lang, op.id + "." + ext[lang]);
      fs.writeFileSync(file, lang === "java" ? code.replace("public class Main", "class Main_" + op.id.replace(/-/g, "_")) : code);
      files[lang].push(file);
    }
  }
  const done = [], skipped = [];
  const check = (lang, bin, args) => {
    if (!has(bin)) { skipped.push(lang); return; }
    const r = spawnSync(bin, args, { encoding: "utf8", maxBuffer: 1e8 });
    assert.equal(r.status, 0, lang + ": " + (r.stderr + r.stdout).slice(0, 1500)); done.push(lang);
  };
  check("curl", "bash", ["-c", 'for f in "$@"; do bash -n "$f" || exit 1; done', "x", ...files.curl]);
  check("python", "python3", ["-c", "import ast,sys\nfor f in sys.argv[1:]: ast.parse(open(f).read(), f)", ...files.python]);
  check("node", "node", ["-e", "const{spawnSync}=require('child_process');for(const f of process.argv.slice(1)){const r=spawnSync(process.execPath,['--check',f]);if(r.status){console.error(f+r.stderr);process.exit(1)}}", ...files.node]);
  check("php", "php", ["-r", 'foreach (array_slice($argv, 1) as $f) { token_get_all(file_get_contents($f), TOKEN_PARSE); }', "--", ...files.php]);
  check("go", "gofmt", ["-e", "-l", ...files.go]);
  check("java", "javac", ["-proc:none", "-d", path.join(dir, "classes"), ...files.java]);
  check("ruby", "ruby", ["-e", "ARGV.each { |f| RubyVM::InstructionSequence.compile_file(f) }", ...files.ruby]);
  console.log(`PASS: ${ops.length * S.LANGUAGES.length} samples built; syntax checked for ${done.join(", ")}${skipped.length ? "; NOT checked (not installed): " + skipped.join(", ") : ""}`);
}

const command = { curl: ["bash"], python: ["python3"], node: ["node"], php: ["php"], go: ["go", "run"], java: ["java"], ruby: ["ruby"] };
function run(lang, name, code, env) {
  const at = path.join(dir, "live-" + lang + "-" + name); fs.mkdirSync(at);
  const file = path.join(at, lang === "java" ? "Main.java" : "sample." + ext[lang]); fs.writeFileSync(file, code);
  const [bin, ...args] = command[lang];
  return new Promise((ok) => {
    const p = spawn(bin, [...args, file], { cwd: at, env: { ...process.env, ...env } }); let out = "", err = "";
    p.stdout.on("data", (c) => (out += c)); p.stderr.on("data", (c) => (err += c)); p.on("close", (code) => ok({ code, out, err }));
  });
}
async function live() {
  const base = process.env.LYDIA_SANDBOX_URL;
  if (!base) { console.log("SKIPPED: live samples need LYDIA_SANDBOX_URL and sandbox keys"); return; }
  if (/lydiacrm\.(duckdns\.org|com)/i.test(base)) throw new Error("Production is refused.");
  const env = { LYDIA_BASE_URL: base.replace(/\/api\/v1\/?$/, ""), LYDIA_API_KEY: process.env.LYDIA_QUICKSTART_KEY, LYDIA_BETA_KEY: process.env.LYDIA_BETA_KEY };
  const by = Object.fromEntries(ops.map((o) => [o.id, o]));
  const call = async (method, p, body) => (await (await fetch(base + p, { method, headers: { Authorization: "Bearer " + (/^\/contacts/.test(p) && method === "POST" ? env.LYDIA_API_KEY : env.LYDIA_BETA_KEY), "Content-Type": "application/json" }, body: JSON.stringify(body) })).json()).data;
  // Awkward text on purpose: quotes, backslash, backtick, dollar, accents, emoji, newline.
  const tricky = (lang) => `O'Neil "Ada" \\ back\`tick $HOME #{x} ünï 🌱 ${lang}\nline two`;
  const failures = []; let n = 0;
  const expect = (lang, what, cond, r) => { n++; if (!cond) failures.push(`${lang} ${what}: exit ${r.code} ${(r.err + r.out).slice(0, 400)}`); };
  await Promise.all(S.LANGUAGES.map(async ([lang]) => {
    const name = "Sample " + lang;
    let r = await run(lang, "post", S.build(by["post-contacts"], lang, { body: { name, notes: tricky(lang), tags: ["sample-" + lang], custom_fields: { vip: true, visits: 2, none: null } } }), env);
    expect(lang, "POST contact", r.code === 0 && r.out.includes("sample-" + lang), r);
    const found = (await (await fetch(`${base}/contacts?limit=5&search=${encodeURIComponent(name)}`, { headers: { Authorization: "Bearer " + env.LYDIA_API_KEY } })).json()).data[0];
    expect(lang, "text arrives unchanged", found && found.notes === tricky(lang) && found.custom_fields.vip === true && found.custom_fields.visits === 2, { code: 0, out: JSON.stringify(found), err: "" });
    r = await run(lang, "list", S.build(by["get-contacts"], lang, { query: { limit: 5, search: name, tag: "sample-" + lang } }), env);
    expect(lang, "GET list with encoded query", r.code === 0 && r.out.includes(found.id), r);
    r = await run(lang, "read", S.build(by["get-contacts-id"], lang, { path: { id: found.id } }), env);
    expect(lang, "GET one", r.code === 0 && r.out.includes(found.id), r);
    r = await run(lang, "put", S.build(by["put-contacts-id"], lang, { path: { id: found.id }, body: { name: name + " edited" } }), env);
    expect(lang, "PUT", r.code === 0 && r.out.includes("edited"), r);
    const ticket = await call("POST", "/tickets", { contact_id: found.id, subject: "Sample " + lang });
    r = await run(lang, "patch", S.build(by["patch-tickets-id"], lang, { path: { id: ticket.id }, body: { status: "pending", responded: true } }), env);
    expect(lang, "PATCH", r.code === 0 && r.out.includes("pending"), r);
    r = await run(lang, "refused", S.build(by["get-pipelines"], lang, {}), { ...env, LYDIA_BETA_KEY: "lydb_not_a_real_key_000000" });
    expect(lang, "HTTP error stops the program", r.code !== 0 && /401/.test(r.err + r.out), r);
    r = await run(lang, "file", S.build(by["get-quotes-id-acceptance-evidence"], lang, { path: { id: "00000000-0000-4000-8000-000000000000" } }), env);
    expect(lang, "missing file is an error", r.code !== 0 && /404/.test(r.err + r.out), r);
  }));
  assert.deepEqual(failures, []);
  console.log(`PASS: ${n} live checks in ${S.LANGUAGES.length} languages against a sandbox`);
}
const only = process.argv[2];
(async () => { if (only !== "live") syntax(); if (only !== "syntax") await live(); })().catch((e) => { console.error(e.message || e); process.exitCode = 1; });
