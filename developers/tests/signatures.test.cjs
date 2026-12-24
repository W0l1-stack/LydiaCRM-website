// Runs the signature check of the outgoing webhook guide in every language:
// a genuine call, a changed body, a wrong secret and an old call.
// Run: node developers/tests/signatures.test.cjs
"use strict";
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process"), { createHmac } = require("node:crypto");
const src = path.join(__dirname, "../tools/verify"), dir = fs.mkdtempSync(path.join(os.tmpdir(), "lydia-sig-"));
const read = (f) => fs.readFileSync(path.join(src, f), "utf8");
const secret = "synthetic-test-secret", body = Buffer.from('{"event":"automation.webhook","contact":{"name":"Zoë “Ada” $x #{y}"}}');
const sign = (key, ts, b) => "sha256=" + createHmac("sha256", key).update(ts + ".").update(b).digest("hex");
const now = String(Math.floor(Date.now() / 1000)), old = String(now - 3600);
const cases = [["genuine", body, now, sign(secret, now, body), true], ["changed body", Buffer.concat([body, Buffer.from(" ")]), now, sign(secret, now, body), false], ["wrong secret", body, now, sign("other", now, body), false], ["old call", body, old, sign(secret, old, body), false], ["no timestamp", body, "abc", "sha256=x", false]];
const w = (f, t) => fs.writeFileSync(path.join(dir, f), t);
w("curl.sh", read("curl.sh"));
w("python.py", read("python.py") + '\nprint("genuine" if is_genuine(open("body.json","rb").read(), os.environ["TIMESTAMP"], os.environ["SIGNATURE"]) else "reject")\n');
w("node.mjs", read("node.mjs") + '\nimport fs from "node:fs";\nconsole.log(isGenuine(fs.readFileSync("body.json"), process.env.TIMESTAMP, process.env.SIGNATURE) ? "genuine" : "reject");\n');
w("php.php", read("php.php") + "\necho isGenuine(file_get_contents('body.json'), getenv('TIMESTAMP'), getenv('SIGNATURE')) ? 'genuine' : 'reject';\n");
w("go.go", read("go.go")); w("main.go", 'package main\nimport ("fmt";"os")\nfunc main(){b,_:=os.ReadFile("body.json");if isGenuine(b,os.Getenv("TIMESTAMP"),os.Getenv("SIGNATURE")){fmt.Println("genuine")}else{fmt.Println("reject")}}\n');
w("Main.java", read("java.java").replace("// Java 17 or newer.\n", "") .replace(/(import [\s\S]*?;\n)\n/, '$1\npublic class Main { public static void main(String[] a) throws Exception { System.out.println(LydiaSignature.isGenuine(java.nio.file.Files.readAllBytes(java.nio.file.Path.of("body.json")), System.getenv("TIMESTAMP"), System.getenv("SIGNATURE")) ? "genuine" : "reject"); } }\n'));
w("ruby.rb", read("ruby.rb") + '\nputs genuine?(File.binread("body.json"), ENV["TIMESTAMP"], ENV["SIGNATURE"]) ? "genuine" : "reject"\n');
const env = { ...process.env, GOCACHE: path.join(dir, "gc"), GO111MODULE: "off", LYDIA_SIGNING_SECRET: secret };
for (const [cmd, ...args] of [["go", "build", "-o", "gobin", "go.go", "main.go"], ["javac", "Main.java"]]) { const r = spawnSync(cmd, args, { cwd: dir, env, encoding: "utf8" }); assert.equal(r.status, 0, cmd + ": " + r.stderr); }
const run = { curl: ["bash", "curl.sh"], python: ["python3", "python.py"], node: ["node", "node.mjs"], php: ["php", "php.php"], go: ["./gobin"], java: ["java", "-cp", ".", "Main"], ruby: ["ruby", "ruby.rb"] };
let n = 0;
for (const [lang, [cmd, ...args]] of Object.entries(run)) for (const [name, b, TIMESTAMP, SIGNATURE, ok] of cases) {
  if (lang === "curl" && name === "no timestamp") continue; // the shell sample expects a number
  fs.writeFileSync(path.join(dir, "body.json"), b);
  const r = spawnSync(cmd, args, { cwd: dir, env: { ...env, TIMESTAMP, SIGNATURE }, encoding: "utf8" });
  assert.equal(r.stdout.trim(), ok ? "genuine" : "reject", `${lang}, ${name}: ${r.stderr}`); n++;
}
console.log(`PASS: ${n} signature checks in ${Object.keys(run).length} languages`);
