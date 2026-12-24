// Run: node developers/tests/portal-reference.test.cjs
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const root = path.resolve(__dirname,"..");
const file = f=>fs.readFileSync(path.join(root,f),"utf8");
const html=file("api-reference.html");
const rows=[...html.matchAll(/data-stage="(quickstart|beta)" data-id="([^"]+)" data-method="([^"]+)" data-scope="([^"]+)" data-evidence="([^"]+)"/g)];
assert.equal(rows.length,68);
assert.equal(new Set(rows.map(r=>r[2])).size,68);
assert.equal(rows.filter(r=>r[1]==="quickstart").length,4);
assert.equal(rows.filter(r=>r[1]==="beta").length,64);
assert.equal(rows.filter(r=>r[5]==="expected-refusal").length,2);
for(const r of rows) {
  const id=r[2];
  const article=html.match(new RegExp('<article class="api-detail[^>]* id="'+id+'"[\\s\\S]*?<\\/article>'))?.[0];
  assert.ok(article?.includes('class="endpoint-contract"'),id);
  assert.ok(article.includes(r[4]),id);
  assert.ok(article.includes('data-copyable="URL"'),id);
  if(r[1]==="beta") {
    assert.ok(article.includes('https://YOUR_SANDBOX_HOST'),id);
    assert.ok(article.includes('data-copyable="request"'),id);
  }
}
const catalog=JSON.parse(file("api-beta-catalog.js").match(/freeze\((\[\[.*\]\])\)/s)[1]);
assert.equal(catalog.length,64);
assert.equal(catalog.filter(r=>r[4]==="expected-refusal").length,2);
assert.deepEqual([...new Set(catalog.map(r=>r[0]))].sort(),rows.filter(r=>r[1]==="beta").map(r=>r[2]).sort());
for(const f of ["index.html","quickstart.html","api-reference.html","beta.html","incoming-webhooks.html","outgoing-webhooks.html","manage.html","api-beta-catalog.js","api-beta-simulator.js"]) {
  assert.doesNotMatch(file(f),/silver-system|n8n-production-c9a85|app\.github\.dev/);
}
for(const f of ["api-beta-catalog.js","api-beta-simulator.js","api-reference-v2.js","manage.js"])new Function(file(f));
console.log("PASS: 68 unique routes, 4 Quick Start, 64 Beta, 2 intended human-action refusals; URL and scoped request contracts, simulator inventory, syntax and no machine-specific hosts.");
