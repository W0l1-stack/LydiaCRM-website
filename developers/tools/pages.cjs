// The words of the seven Developers pages. build.cjs wraps them in the shared
// header, navigation and footer.
"use strict";
const fs = require("node:fs"), path = require("node:path");

module.exports = (ctx) => {
  const { esc, code, codebox, looseSample, languages, crumbs, note, table, verb, stagePill, pretty, article, aboutBox, ops, families, about, byId, answers, evidence } = ctx;
  const home = (label) => crumbs(["Developers", "index.html"], [label]);
  const beta = ops.filter((o) => o.stage === "beta"), quick = ops.filter((o) => o.stage !== "beta"), refused = ops.filter((o) => o.refusal);
  const count = (f) => ops.filter((o) => o.family === f).length;
  const link = (id, text) => `<a href="api-reference.html#${id}">${text || esc(byId.get(id).title)}</a>`;
  const defs = {};

  // ---------------------------------------------------------------- Home
  // Line icons, drawn for these pages. They repeat the words beside them, so
  // screen readers skip them.
  const icon = (d) => `<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  const icons = {
    contact: icon('<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10.5" r="2.2"/><path d="M5.8 16.2c.6-1.7 1.8-2.4 3.2-2.4s2.6.7 3.2 2.4M15 9.5h3M15 13.5h3"/>'),
    into: icon('<path d="M12 3v11M7.8 10 12 14.2 16.2 10M4 15v3.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.500V15"/>'),
    out: icon('<path d="M20.5 3.5 10.6 13.400M20.5 3.500l-6.2 17-3.7-7.1-7.1-3.700z"/>'),
    key: icon('<circle cx="8" cy="15.5" r="4.5"/><path d="m11.3 12.2 8.2-8.200M16.2 7.300l2.8 2.8"/>'),
    flask: icon('<path d="M9.5 3h5M10.5 3v6.200L5.2 18a2 2 0 0 0 1.7 3h10.200a2 2 0 0 0 1.7-3l-5.3-8.800V3M7.8 14.500h8.4"/>'),
    file: icon('<path d="M13.5 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.500zM13.5 3v5.500H19M10 12.5 8.2 14.5 10 16.500M14 12.500l1.8 2L14 16.5"/>'),
    search: icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'),
    help: icon('<path d="M20 14.500a2 2 0 0 1-2 2H9l-4.5 4V5.500a2 2 0 0 1 2-2H18a2 2 0 0 1 2 2z"/><path d="M8.5 8.500h7M8.5 12h4.5"/>'),
  };
  const card = (href, title, text) => `<li><a class="card" href="${href}"><h3>${title}</h3><p>${text}</p></a></li>`;
  const first = { ...byId.get("get-contacts"), example: { path: {}, query: {} } };
  // Three fields of the recorded answer, set tight so that it fits a phone.
  const { name, email, tags } = answers["get-contacts"].data[0];
  const shown = `{\n  "data": [{\n    "name": ${JSON.stringify(name)},\n    "email": ${JSON.stringify(email)},\n    "tags": ${JSON.stringify(tags)}\n  }],\n  "error": null\n}`;
  const way = (pic, title, text, links) => `<li class="card way"><span class="pic">${icons[pic]}</span><h3>${title}</h3><p>${text}</p><ul>${links.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("")}</ul></li>`;
  const more = (pic, href, title, text, extra = "") => `<li><a class="card more" href="${href}"${extra}>${icons[pic]}<span><b>${title}</b>${text}</span></a></li>`;
  defs["index.html"] = {
    title: "Home", description: "Connect your website, tools and automations to LydiaCRM.", scripts: ["api-samples.js"],
    body: `<div class="hero"><div class="pitch"><p class="eyebrow">LydiaCRM API and webhooks</p><h1>Connect LydiaCRM to the tools you already use</h1><p>Read and add contacts from your code, turn website forms into leads, and tell n8n, Make or your own server when something happens.</p>
<p class="actions"><a class="btn bright" href="quickstart.html">Make your first request</a><a class="btn ghost" href="api-reference.html">Browse all ${ops.length} calls</a></p>
<p><button type="button" class="btn find" data-find hidden>${icons.search}Search calls and guides</button></p></div>
<div class="demo">${looseSample(first, "List contacts")}
${codebox("Answer · 200", shown, { label: "Shortened example answer" })}
<p class="small">Fake data, shortened. <a href="api-reference.html#get-contacts">See the full answer</a></p></div></div>
<h2 id="start">Your first answer in three steps</h2>
<ol class="trio"><li><a href="quickstart.html#key"><b>Create a key</b><span>Sign in to Manage as an owner or admin. The key shows once.</span></a></li><li><a href="quickstart.html#request"><b>Send the request</b><span>Copy the code in one of seven languages. It only reads.</span></a></li><li><a href="quickstart.html#answer"><b>Check the answer</b><span>Status 200 means that it worked. Your contacts are in <code>data</code>.</span></a></li></ol>
<h2 id="tasks">What do you want to do?</h2>
<ul class="cards three">
${way("contact", "Read and add contacts", "Use the API from your own code, or from n8n and Make.", [["quickstart.html#request", "Read your contacts"], ["quickstart.html#create", "Add a contact"], ["quickstart.html#tools", "Use n8n or Make"]])}
${way("into", "Bring leads in", "Give a form one private address. What it posts becomes a contact.", [["incoming-webhooks.html#create", "Create the address"], ["incoming-webhooks.html#send", "Send a test event"], ["incoming-webhooks.html#duplicates", "Stop duplicates"]])}
${way("out", "Send updates out", "Add a step to an automation, and it posts to your system.", [["outgoing-webhooks.html#choose", "Choose the step"], ["outgoing-webhooks.html#example", "See what arrives"], ["outgoing-webhooks.html#history", "Check a delivery"]])}
</ul>
<h2 id="status">What works today</h2>
<ul class="states"><li><span class="pill live">Live workspaces</span><span><a href="api-reference.html#quickstart">${quick.length} Quick Start calls</a>: list, read and create contacts, and list open AI Work.</span></li><li><span class="pill live">Live workspaces</span><span><a href="incoming-webhooks.html">Incoming</a> and <a href="outgoing-webhooks.html">outgoing webhooks</a>. Outgoing ones are sent by automation steps.</span></li><li><span class="pill beta">Beta, live workspaces</span><span><a href="beta.html">${beta.length} Beta calls</a> for deals, tasks, jobs, quotes, invoices and more. An owner or admin opts the workspace in first.</span></li></ul>
<h2 id="resources">Browse the API by resource</h2>
<ul class="groups">${families.map((f, i) => `<li><a href="api-reference.html#module-${i + 1}">${esc(f)}<small>${esc(about[f].purpose)}</small><span>${count(f)} calls</span></a></li>`).join("")}</ul>
<h2 id="more">Keys, files and help</h2>
<ul class="cards two">
${more("key", "manage.html", "Manage keys and webhooks", "Create, rotate or revoke a key, and see webhook deliveries.")}
${more("flask", "beta.html#try", "Try a Beta call", "Simulate it in the page. Nothing is sent.")}
${more("file", "lydiacrm-openapi.json", "Download the OpenAPI file", `Import all ${ops.length} calls into Postman, Insomnia or a code generator.`, " download")}
${more("help", "../docs.html", "Help Centre", "Guides for using LydiaCRM.")}
</ul>
<h2 id="help">Report a problem</h2><p>Sign in to LydiaCRM and choose <b>Feedback</b> in the top bar. Include the request ID and the time, and leave out keys and customer details.</p>`,
  };

  // --------------------------------------------------------- Quick Start
  defs["quickstart.html"] = {
    title: "Quick Start", description: "Create a key, read your contacts, then add one.", scripts: ["api-samples.js"],
    body: `${home("Quick Start")}<h1>Make your first request</h1><p class="lead">You need a LydiaCRM workspace where you are an owner or admin. The first request only reads, so it changes nothing.</p>
${aboutBox([["Purpose", 'To get from no key to a first real answer from your own workspace.'], ["Use it when", 'You connect something to LydiaCRM for the first time, or a connection stopped and you want to test it on its own.'], ["How it works", 'You create a key, send one request with it and check the answer. The same key and address then work in your code, in n8n and in Make.']])}
<ol class="steps">
<li><h2 id="key">Create a key</h2><p>Open <a href="manage.html">Manage</a>, sign in and choose <b>API keys</b>. Manage needs two-step sign-in, which you turn on in LydiaCRM under Settings, Account. Give the key a name, leave <b>Read contacts</b> ticked and create it.</p><p>The key shows once. Put it in your tool's password store, and never in a web page, a shared document or a chat.</p></li>
<li><h2 id="settings">Set two values</h2><p>The code reads your address and key from the environment, so neither ends up in a file that you share.</p>
${codebox("Terminal", 'export LYDIA_BASE_URL="https://your-lydiacrm-address"\nread -rs LYDIA_API_KEY && export LYDIA_API_KEY')}
<p><code>LYDIA_BASE_URL</code> is the address where you sign in to LydiaCRM, with no slash at the end. After the second line, paste the key and press Enter. It does not show on the screen.</p></li>
<li><h2 id="request">Read your contacts</h2>${looseSample({ ...byId.get("get-contacts"), example: { path: {}, query: { limit: 5 } } }, "List five contacts")}</li>
<li><h2 id="answer">Check the answer</h2><p>Status 200 means that it worked. Your records are in <code>data</code>, and an empty list is a normal answer for a new workspace.</p>
${codebox("Every answer has the same three parts", pretty({ data: [{ id: "11111111-1111-4111-8111-111111111111", name: "Ada Example", email: "ada@example.test" }], error: null, meta: { count: 1 } }))}
<p>This example is shortened. ${link("get-contacts", "The full answer")} is in the reference.</p></li>
</ol>
<h2 id="create">Add a contact</h2><p>This writes to your workspace. Create a second key with <b>Create contacts</b> ticked, and try it in a test workspace first.</p>
${looseSample(byId.get("post-contacts"), "Create a contact")}
<h2 id="calls">The four Quick Start calls</h2>${table("Available in live workspaces", ["Call", "Address", "Key permission"], quick.map((o) => [link(o.id), `${verb(o.method)} ${code(o.path)}`, code(o.scope)]))}
<h2 id="errors">When it does not work</h2>${table("Common answers", ["Status", "What happened", "What to do"], [
      ["<b>401</b>", "The key is missing, wrong or revoked.", "Check that the header reads <code>Authorization: Bearer</code>, then a space, then the whole key."],
      ["<b>403</b>", "The key is valid, but not for this call.", "Create a key with the permission in the table above."],
      ["<b>400</b>", "A value is missing or not accepted.", "Read <code>error.message</code>, then the field list of that call."],
      ["<b>429</b>", "Too many requests.", "Wait a minute, then send fewer."],
    ])}
<h2 id="tools">Use n8n or Make</h2>
<ul class="cards two"><li class="card"><h3>n8n</h3><p>Add an <b>HTTP Request</b> node. Choose GET and enter your address followed by <code>/api/v1/contacts</code>. For authentication, save a <b>Header Auth</b> credential with the name <code>Authorization</code> and the value <code>Bearer</code>, a space and your key.</p></li><li class="card"><h3>Make</h3><p>Add an <b>HTTP</b> module that makes a request. Choose GET, enter the same address and keep the key in a keychain. Turn on <b>Parse response</b>, then map the fields inside <code>data</code>.</p></li></ul>
<h2 id="next">Next</h2><ul><li><a href="api-reference.html">Look up a call</a> and change its values in Try it.</li><li><a href="incoming-webhooks.html">Receive leads</a> without writing any API code.</li></ul>`,
  };

  // -------------------------------------------------------- API reference
  const words = (o) => [o.id, o.title, o.path, o.family, o.scope, o.use, o.purpose, o.method].join(" ").toLowerCase();
  const tree = `<h2>Calls</h2><nav class="tree" aria-label="API calls">${families.map((f) => `<details><summary><span>${esc(f)}</span><small>${count(f)}</small></summary>${ops.filter((o) => o.family === f).map((o) => `<a href="#${o.id}">${verb(o.method)}<span>${esc(o.title)}</span></a>`).join("")}</details>`).join("")}</nav>`;
  const tester = `<dialog id="tester" aria-labelledby="t-title"><form id="t-form" novalidate>
<div class="t-head"><h2 id="t-title" tabindex="-1">Try it</h2><button type="button" class="btn quiet small" id="t-close">Close</button></div>
<div class="t-grid"><div>
<p><code id="t-route"></code></p>
<fieldset class="box"><legend class="sr">What should happen</legend>
<label class="choice"><input type="radio" name="t-mode" value="simulate" checked><span>Simulate<small>Nothing is sent. You see the example answer from the reference.</small></span></label>
<label class="choice"><input type="radio" name="t-mode" value="sandbox"><span>Send to a sandbox<small>A real request, to a sandbox with fake data. Live workspaces are refused.</small></span></label></fieldset>
<details class="box" id="t-connect" open hidden><summary>Authentication</summary>
<div class="note warn"><p>The hosted Beta sandbox does not accept requests from this website yet, so sending works only with a sandbox that you run and that allows this site. Simulate always works. To call your live workspace, copy the code and run it with your own key.</p><p>Replace the example IDs with IDs from your sandbox.</p></div>
<div class="field"><label for="t-address">Sandbox address</label><input id="t-address" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://name-8080.app.github.dev" aria-describedby="t-address-err"><span class="err" id="t-address-err"></span></div>
<div class="field"><label for="t-key" id="t-key-label">Sandbox key</label><input id="t-key" type="password" autocomplete="off" aria-describedby="t-key-about t-key-err"><small id="t-key-about">Needs the permission <code id="t-scope"></code>. The key stays on this page until you close this window. It is not saved, and it never appears in the code.</small><span class="err" id="t-key-err"></span></div></details>
<details class="box" id="t-path-box" open><summary>Path parameters</summary><div id="t-path"></div></details>
<details class="box" id="t-query-box" open><summary>Query parameters</summary><div id="t-query"></div><details id="t-more-box"><summary></summary><div id="t-more"></div></details></details>
<details class="box" id="t-body-box" open><summary>Body</summary><div class="field"><label for="t-body">JSON</label><textarea id="t-body" rows="12" spellcheck="false" aria-describedby="t-body-err"></textarea><span class="err" id="t-body-err"></span></div><div class="field"><label for="t-add">Add an optional field</label><select id="t-add"></select></div></details>
<p class="err" id="t-warn" role="status"></p>
<div id="t-write" hidden><label class="choice"><input type="checkbox" id="t-confirm" aria-describedby="t-confirm-err"><span>I know that this changes data in the sandbox</span></label><span class="err" id="t-confirm-err"></span></div>
<div class="actions"><button type="submit" class="btn" id="t-send">Simulate</button><span id="t-status" role="status"></span></div>
</div><div>
${codebox("Your request", "", { label: "Code for your request" })}
<section class="result" id="t-result" aria-label="Answer"></section>
</div></div></form></dialog>`;
  defs["api-reference.html"] = {
    title: "API Reference", description: `All ${ops.length} API calls with fields, limits, errors and code in seven languages.`, wide: true, sideExtra: tree,
    csp: { "connect-src": "https://*.app.github.dev http://127.0.0.1:* http://localhost:*" }, scripts: ["api-samples.js", "api-contracts.js", "api-answers.js"], after: ["api-reference.js", "api-tester.js"],
    body: `<section id="operations" class="dir" aria-label="All API calls">${home("API Reference")}<h1>API Reference</h1><p class="lead">Every call with its own fields, limits, errors and code in seven languages. ${quick.length} are Quick Start, for every workspace, and ${beta.length} are Beta, for workspaces that <a href="beta.html#start">opt in</a>.</p>
${aboutBox([["Purpose", 'To look up exactly what each call needs and what it gives back.'], ["Use it when", 'You know what you want to do and need the address, the fields or the code for it.'], ["How it works", 'Search or filter the list, then open a call. Each one starts with its purpose, then lists its fields and errors, with code beside them.']])}
<p>Addresses start with the one where you sign in to LydiaCRM. New here? <a href="quickstart.html">Make your first request</a>.</p>
<div class="tools" hidden><label for="api-find">Search<input id="api-find" type="search" autocomplete="off" placeholder="Contact, quote, /jobs…"></label><label for="api-stage">Status<select id="api-stage" data-pick="Status"><option value="all">All</option><option value="quickstart">Quick Start</option><option value="beta">Beta</option></select></label><label for="api-method">Method<select id="api-method" data-pick="Method"><option value="all">All</option>${["GET", "POST", "PUT", "PATCH"].map((m) => `<option>${m}</option>`).join("")}</select></label></div>
<p id="api-count" role="status" class="muted"></p>
<p id="api-empty" hidden>No call matches. <button type="button" class="btn quiet small" id="api-reset">Clear the filters</button></p>
${families.map((f, i) => `<section data-group id="module-${i + 1}"><h2>${esc(f)}<span>${count(f)} operations</span></h2><p class="about-group"><b>${esc(about[f].purpose)}</b> ${esc(about[f].how)}</p><ul>${ops.filter((o) => o.family === f).map((o) => `<li data-op data-stage="${o.stage}" data-method="${o.method}" data-words="${esc(words(o))}"><a href="#${o.id}">${verb(o.method)}<b>${esc(o.title)}</b>${stagePill(o)}<code>${esc(o.path)}</code><small>${esc(o.purpose)}</small></a></li>`).join("")}</ul></section>`).join("\n")}</section>
<section id="details" aria-label="API call">${ops.map(article).join("\n")}</section>
${tester}`,
  };

  // ---------------------------------------------------------------- Beta
  const s = evidence.summary;
  defs["beta.html"] = {
    title: "Beta", description: `How to use the ${beta.length} Beta calls in your workspace, what a Beta key can reach and what has been tested.`,
    body: `${home("Beta")}<h1>Beta API</h1><p class="lead">${beta.length} calls for deals, tasks, requests, jobs, quotes, invoices and automations. They work in your live workspace once an owner or admin opts it in.</p>
${aboutBox([["Purpose", 'To run more of LydiaCRM from your own code, n8n or Make: deals, tasks, jobs, quotes and invoices.'], ["Use it when", 'The four Quick Start calls are not enough for what you want to connect.'], ["How it works", 'You opt the workspace in, then make a Beta key that reaches only the calls and branches you tick.']])}
${note("<p><b>Beta calls work on your real data.</b> A record that a call creates or changes is a real one, and it can start your own automations. Beta calls can also still change, so check the reference before you rely on one.</p>", "warn")}
<div class="actions"><a class="btn" href="manage.html">Opt in and make a key</a><a class="btn quiet" href="api-reference.html#beta">Browse the ${beta.length} Beta calls</a></div>
<h2 id="start">Turn Beta on</h2>
<ol><li>Open <a href="manage.html">Manage</a> and sign in as the owner or an admin.</li><li>Under <b>Beta opt-in</b>, choose <b>Opt in</b>. If you have branches, tick the ones that Beta keys may reach first.</li><li>Under <b>Create an API key</b>, choose <b>Beta key</b>. Tick only the calls you need and how long the key lasts, then create it.</li><li>Copy the key into your tool's password store. It shows once.</li><li>Send <a href="api-reference.html#get-pipelines">List pipelines</a> first. It only reads.</li></ol>
<p>To stop, choose <b>Opt out</b> in Manage. Every Beta key of the workspace stops on its next call, and Quick Start keys keep working.</p>
<h2 id="try">Three calls to start with</h2><ul class="cards three">
${card("api-reference.html#get-pipelines", "List pipelines", "See your sales stages and their IDs, which the deal calls need.")}
${card("api-reference.html#post-quotes", "Create a quote", "Draft a priced quote from another system. It is not sent to the customer.")}
${card("api-reference.html#get-visits-due", "List repeat visits that could not be booked", "Find the visits in a series that clash and need a person.")}</ul>
<p>To look before you use a key, choose <b>Try it</b> on any call. It starts in Simulate, which sends nothing and shows the example answer. Try it never sends to a live workspace.</p>
<h2 id="keys">How Beta keys differ</h2>${table("Quick Start and Beta keys", ["", "Quick Start", "Beta"], [
      ["Starts with", "<code>lyd_</code>", "<code>lydb_</code>"], ["Works in", "Every live workspace", "Live workspaces that opted in"], ["Reaches", `The ${quick.length} Quick Start calls that you tick`, "The exact Beta calls and branches that you tick"], ["Lasts", "Until you revoke it", "1 to 90 days, as you choose"], ["Stops when", "You revoke or rotate it", "You revoke or rotate it, it expires, or the workspace opts out"],
    ])}
<h2 id="refusals">Two calls that refuse on purpose</h2><p>${refused.map((o) => link(o.id)).join(" and ")} always answer 403 to an API key. A visit is proof that work was done, so a signed-in team member records it. The reference still describes both calls, so that you can plan around them.</p>
<h2 id="evidence">What has been tested</h2>${table("Test runs with fake data", ["Where", "Result"], [
      ["Hosted sandbox, over its public address, 24 December 2026", "62 of 64 Beta calls passed, and the other two refused as designed. All 4 Quick Start calls and all 22 key and sign-in checks passed. One signed webhook arrived."],
      ["Private sandbox, 24 December 2026", `All ${s.operations} examples in the reference answered as written, and so did ${s.validation_checks + s.rule_checks} checks of wrong or missing values.`],
      ["n8n workflows for all 68 calls, against the hosted sandbox, 24 December 2026", "66 calls answered as expected, and the two that refuse on purpose did. None failed. One signed webhook arrived in n8n."],
      ["Private copy of the live server, set up the way it opens to workspaces, 24 December 2026", "62 of 64 Beta calls passed, and the other two refused as designed. All 22 key and sign-in checks passed, and so did opting in, opting out and pausing."],
      ["Try it from this website to the hosted sandbox", "Not done yet. The sandbox does not accept requests from this site."],
    ])}
<h2 id="feedback">Give feedback</h2><p>Sign in to LydiaCRM and choose <b>Feedback</b> in the top bar. On a phone, look for the speech bubble with a plus sign. Choose <b>Bug</b>, <b>Idea</b> or <b>Other</b>, paste the notes below and send them. Nothing on this page is sent for you.</p>
${codebox("Feedback notes", "Call (method and address):\nWhat I tried to do:\nWhat I expected:\nWhat I saw (status and error code):\nRequest ID and time:")}
<p>Leave out keys, passwords and customer details.</p>`,
  };

  // --------------------------------------------------- Incoming webhooks
  const event = { event: "form.submitted", contact: { name: "Ada Example", email: "ada@example.test", phone: "+15555550123", company: "Example Ltd", tags: ["website-lead"] }, message: "Please call me about a quote." };
  const incoming = { id: "incoming", method: "POST", path: "", title: "Send an event", stage: "quickstart", noKey: true, env: { url: "LYDIA_INCOMING_URL" }, headers: { "Idempotency-Key": "form-1042" }, pathParams: [], query: [], body: [], example: { path: {}, query: {}, body: event } };
  defs["incoming-webhooks.html"] = {
    title: "Incoming Webhooks", description: "Post JSON to a private address to create contacts and start automations.", scripts: ["api-samples.js"],
    body: `${home("Incoming Webhooks")}<h1>Incoming webhooks</h1><p class="lead">Give a form, a website or another tool one private address. Whatever it posts becomes a contact and can start an automation.</p>
${aboutBox([["Purpose", 'To bring leads and events into LydiaCRM the moment that they happen.'], ["Use it when", 'Another tool can post JSON to an address, but you do not want to write API code.'], ["How it works", 'The tool posts to your address. LydiaCRM checks for a repeat, finds or creates the contact, and starts your automation.']])}
<ol class="flow"><li><b>Your tool</b><span>Posts JSON to the address</span></li><li><b>LydiaCRM</b><span>Checks for a repeat, then finds or creates the contact</span></li><li><b>Your automation</b><span>Starts on Webhook received</span></li></ol>
<ol class="steps">
<li><h2 id="create">Create the address</h2><p>Open <a href="manage.html">Manage</a>, sign in and choose <b>Incoming webhooks</b>. Name it after the tool that will use it, then copy the address.</p>${note("<p><b>The address is the password.</b> Anyone who has it can add contacts. Keep it on a server or in your tool, not in the code of a public web page. If it leaks, delete it and create another.</p>", "warn")}</li>
<li><h2 id="automation">Choose what it starts</h2><p>In LydiaCRM, create an automation with the trigger <b>Webhook received</b> and pick this webhook. For a first test, add one harmless step, such as adding a tag. If you skip this, the contact is still saved.</p></li>
<li><h2 id="send">Send a test event</h2>${looseSample(incoming, "Send an event")}</li>
<li><h2 id="check">Check that it arrived</h2><p>In Manage, open <b>History</b> beside the webhook. Then check the contact and the automation run in LydiaCRM.</p>${codebox("First answer · 200", pretty({ data: { received: true, contact_id: "11111111-1111-4111-8111-111111111111" }, error: null, meta: null }))}
<p>200 means that LydiaCRM has the event. The automation runs afterwards, so a step can still fail there.</p></li>
</ol>
<h2 id="fields">What LydiaCRM reads from the body</h2><p>Send any JSON object up to 128 KiB. These fields can sit at the top, or inside <code>contact</code>, <code>data</code>, <code>person</code> or <code>lead</code>. Your automation can use the whole body.</p>
${table("Contact fields", ["Field", "How it is used"], [["<code>email</code>, <code>phone</code>", "Find an existing contact, or create one when nobody matches."], ["<code>name</code>", "The contact's name."], ["<code>company</code>", "The company name. <code>company_name</code> and <code>organization</code> work too."], ["<code>tags</code>", "A list, or one text with commas, such as <code>vip, newsletter</code>."]])}
<p>With no email address or phone number, the event is still accepted, but no contact is matched. The answer then shows an ID of zeros.</p>
<h2 id="duplicates">Stop duplicates</h2><p>Tools send again when they do not hear back. Send the same <code>Idempotency-Key</code> with each attempt for one event, and LydiaCRM handles it once. <code>X-Idempotency-Key</code> and <code>X-Event-ID</code> work the same way.</p>
${codebox("Same key again · 200", pretty({ data: { duplicate: true, received: true }, error: null, meta: null }))}
<p>Use the ID of the form entry or order, not a random value for each attempt. Without a key, every post counts as a new event.</p>
<h2 id="answers">Answers and what to do</h2>${table("Answers of an incoming webhook", ["Status and code", "Why", "What to do"], [
      ["<b>200</b> <code>received</code>", "The event is saved.", "Do not send it again."], ["<b>200</b> <code>duplicate</code>", "This key was handled before.", "Nothing. This is a success."],
      ["<b>400</b> <code>invalid_json</code>", "The body is not JSON, or is over 128 KiB.", "Check the JSON and its size. Sending the same body again will not help."], ["<b>404</b> <code>not_found</code>", "There is no webhook at this address, or it was deleted.", "Copy the address again from Manage."],
      ["<b>410</b> <code>inactive</code>", "The webhook is turned off.", "Create a new one."], ["<b>429</b> <code>rate_limited</code>", "Over 120 posts in a minute from one address.", "Wait a minute, then send again with the same key."], ["<b>500</b>", "Nothing was saved.", "Send again with the same key."],
    ])}
<h2 id="tools">Use n8n or Make</h2><ul class="cards two"><li class="card"><h3>n8n</h3><p>Add an <b>HTTP Request</b> node with POST and the address. Send a JSON body and add an <code>Idempotency-Key</code> header that holds the ID of your item.</p></li><li class="card"><h3>Make</h3><p>Add an <b>HTTP</b> module with POST and the address. Choose JSON as the body type and add the <code>Idempotency-Key</code> header.</p></li></ul>
<h2 id="signature">Is there a signature?</h2><p>No. LydiaCRM does not check a signature on incoming posts, so the private address is the only protection. Treat what arrives as unchecked, and do not let it start a payment or a bulk message by itself.</p>
<p>All answers on this page were recorded from a private sandbox on 24 December 2026.</p>`,
  };

  // --------------------------------------------------- Outgoing webhooks
  const verify = Object.fromEntries(Object.entries({ curl: "curl.sh", python: "python.py", node: "node.mjs", php: "php.php", go: "go.go", java: "java.java", ruby: "ruby.rb" }).map(([k, f]) => [k, fs.readFileSync(path.join(__dirname, "verify", f), "utf8").trimEnd()]));
  const sent = { account_id: "00000001-0000-4000-8000-000000000001", contact: { address: { city: null, country: null, line1: null, line2: null, line3: null, postal_code: null, region: null }, company: null, custom_fields: {}, email: "ada@example.test", id: "11111111-1111-4111-8111-111111111111", name: "Ada Example", phone: null, tag: "vip", tags: ["website-lead", "vip"], trigger: "tag_added" }, contact_id: "11111111-1111-4111-8111-111111111111", event: "automation.webhook", sent_at: "2026-12-24T09:35:20Z" };
  defs["outgoing-webhooks.html"] = {
    title: "Outgoing Webhooks", description: "Have an automation post to your system, check the signature and handle retries.", scripts: ["api-samples.js"],
    body: `${home("Outgoing Webhooks")}<h1>Outgoing webhooks</h1><p class="lead">Add a step to an automation, and LydiaCRM posts JSON to n8n, Make or your own server when the automation reaches it.</p>
${aboutBox([["Purpose", 'To tell another system when something happens in LydiaCRM.'], ["Use it when", 'Your own system must act on a change, such as a won deal, without asking the API again and again.'], ["How it works", 'An automation reaches the step and posts JSON to your address. Your server checks the signature, saves the event and answers.']])}
${note("<p>You decide in the automation what sets it off, such as a new tag, a form or a deal that moves. There is no separate list of events to subscribe to.</p>")}
<h2 id="choose">Choose the step</h2>${table("The two steps that post to your system", ["", "Connected-app request", "Send a webhook"], [
      ["Address", "The endpoint that you connect in Manage", "Typed into the step"], ["Signing secret", "The one that you enter in Manage", "The one that you enter in Manage. Without one there, LydiaCRM signs with a secret of its own that you cannot check."],
      ["Body", "The fields that you choose in the step", "The contact, or your own JSON"], ["If your server fails", "Sent once. Check your server before you run it again.", "Sent up to 3 times"], ["Shown in Delivery history", "Yes", "Yes"],
    ])}
<p>Use <b>Send a webhook</b> when you want retries. Use <b>Connected-app request</b> when a repeat would do harm, because it is sent once. Enter a signing secret in Manage first, so that you can check calls from both.</p>
<ol class="steps">
<li><h2 id="connect">Connect your endpoint</h2><p>Open <a href="manage.html">Manage</a>, sign in and choose <b>Outgoing webhooks</b>. Enter an <code>https://</code> address that you control and a long random signing secret. Keep the same secret on your server as <code>LYDIA_SIGNING_SECRET</code>.</p>${codebox("Make a signing secret", "openssl rand -hex 32")}<p>In n8n, use the address of a <b>Webhook</b> node. In Make, use a <b>Custom webhook</b>. Addresses on a private network are refused.</p></li>
<li><h2 id="step">Add the step</h2><p>In LydiaCRM, open an automation, add <b>Connected-app request</b> and pick your connection. Use made-up contacts while you test.</p></li>
<li><h2 id="receive">Answer quickly</h2><p>Check the signature, save the event, and answer with any 2xx status within 10 seconds. Do slow work afterwards.</p></li>
</ol>
<h2 id="example">What arrives</h2>
${codebox("Headers", "Content-Type: application/json\nUser-Agent: Lydia-CRM-Webhook/1\nX-Lydia-Timestamp: 1798104920\nX-Lydia-Signature: sha256=<64 hexadecimal characters>\nX-Lydia-Event-Id: evt_22222222222242228222222222222222\nX-Lydia-Delivery-Attempt: 1")}
${codebox("Body of Send a webhook", pretty(sent))}
<p>This is a shortened copy of a real call from a sandbox. <code>contact</code> holds the whole contact, plus the trigger and what set it off. The last two headers come with Send a webhook only. The body of a Connected-app request is the object that you build in the step, with nothing added.</p>
<h2 id="signature">Check the signature</h2><p>The signature is an HMAC-SHA256 of the timestamp, a full stop and the raw body. Use the body exactly as it arrived, before anything parses it. Refuse a call that is more than 5 minutes old, so that a copied call cannot be sent again later.</p>
${languages("Check that a call is genuine", verify)}
<p>This works for both steps once you have entered a signing secret in Manage. If you leave it empty, Send a webhook still carries a signature, but LydiaCRM made it with a secret of its own, so you cannot check it. A Connected-app request then has none.</p>
<h2 id="retries">Retries</h2>${table("What each step does with your answer", ["Your answer", "Send a webhook", "Connected-app request"], [
      ["Any 2xx", "Delivered", "Delivered"], ["4xx", "Failed at once, with no retry", "Failed at once"], ["5xx, or nothing within 10 seconds", "Tried again after about 5 seconds, then after about 10 more. After 3 attempts it is marked as failed.", "Failed at once. Check whether your server did the work before you run it again."],
    ])}
<h2 id="duplicates">Handle duplicates</h2><p>If your answer gets lost, the same event can arrive twice. For Send a webhook, <code>X-Lydia-Event-Id</code> stays the same on every attempt, so save it and skip an ID that you have handled. The signature does not cover this header. <code>X-Lydia-Delivery-Attempt</code> counts the attempts. A Connected-app request is sent once and has no event ID, so add your own to its body, such as an order number.</p>
<h2 id="history">Check a delivery</h2><p>In <a href="manage.html">Manage</a>, choose <b>Outgoing webhooks</b> to see the newest deliveries of both steps. For the other steps of the same run, open the automation in LydiaCRM.</p>
${table("Examples from a sandbox", ["Outcome", "Detail", "What it means"], [["Succeeded", "Step executed", "Your server answered with a 2xx status."], ["Failed", "the receiving address refused the call (status 400)", "Your server said no. Fix the address or the body, then run the automation again."], ["Failed", "the receiving address had a server error (status 500); server errors are retried up to 3 times", "All 3 attempts failed. Look at your server's log."]])}
<h2 id="problems">Common problems</h2>${table("Problems and fixes", ["What you see", "Likely cause", "Fix"], [
      ["The signature never matches", "The body was parsed and written out again, or no signing secret is entered in Manage", "Use the raw body, and enter the same secret in Manage and on your server"], ["The signature matches only sometimes", "Your server's clock is off by over 5 minutes", "Turn on automatic time"], ["Nothing arrives", "The automation is off, or its trigger did not fire", "Open the automation's runs first"], ["Blocked as a private network", "The address is not public", "Use a public https:// address"], ["The endpoint did not respond within 10 seconds", "Your server does the work before it answers", "Save the event, answer, then do the work"],
    ])}
<p>Signatures, retries and outcomes were checked in a private sandbox on 24 December 2026. The hosted sandbox also delivered one signed webhook to a test receiver.</p>`,
  };

  // -------------------------------------------------------------- Manage
  const console_ = fs.readFileSync(path.join(__dirname, "manage-console.html"), "utf8");
  defs["manage.html"] = {
    title: "Manage", description: "Sign in to create and revoke API keys and to set up webhooks.", noindex: true, csp: { "connect-src": "https://lydiacrm.duckdns.org" }, scripts: [], after: ["manage.js"],
    body: `${home("Manage")}<h1>Manage keys and webhooks</h1><p class="lead">Sign in as the owner or an admin of a workspace, with two-step sign-in turned on. Keys and webhooks are managed here, and nowhere else.</p>
${aboutBox([["Purpose", 'To decide which tools can reach your workspace, and to stop one at any time.'], ["Use it when", 'You need a new key or webhook, want to see what arrived, or think that a key has leaked.'], ["How it works", 'You sign in, pick a tab, and create, rotate or revoke what you need. A revoked or rotated key stops on its next request.']])}
<noscript><div class="note warn"><p>Turn on JavaScript to sign in. Do not type a password before then.</p></div></noscript>
${console_}
<section aria-label="Help with this page"><h2 id="connect">If sign-in cannot connect</h2><p>Nothing has been created or changed. This page can reach LydiaCRM only from the official Developers site, and only for sign-in, keys, webhooks and branches. Check the address of this page, then try again later. Never type your password into a copy of this page.</p>
<h2 id="safety">How this page protects you</h2><ul><li>Two-step sign-in is required here, even if your LydiaCRM sign-in does not ask for it. Turn on <b>Multi-factor sign-in</b> in LydiaCRM under Settings, Account.</li><li>Your sign-in only opens keys and webhooks, and ends after 30 minutes. Signing out ends it at once.</li><li>It stays in this tab's memory. Closing the tab removes it from here, but only signing out ends it before the 30 minutes are over.</li><li>A key shows once, right after you create or rotate it.</li><li>Revoking or rotating a key stops the old one on its next request.</li><li><b>Changes</b> lists who created, rotated or revoked a key, or changed a webhook, and when.</li></ul></section>`,
  };
  return defs;
};
