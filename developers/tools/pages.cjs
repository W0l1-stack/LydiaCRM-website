// The words of the Developers pages. build.cjs wraps them in the shared
// header, navigation and footer.
"use strict";
const fs = require("node:fs"), path = require("node:path");

module.exports = (ctx) => {
  const { esc, code, codebox, looseSample, languages, crumbs, note, table, verb, stagePill, pretty, article, aboutBox, ops, families, groups, about, byId, answers, X, API } = ctx;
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
  // One job: what it is for, the way the data goes, the first step, and the guide.
  const job = (pic, title, small, text, flow, [href, label], links) => `<details name="job"><summary><span class="pic">${icons[pic]}</span><span><b>${title}</b><small>${small}</small></span></summary><div class="job"><div><p>${text}</p><p class="path">${flow.map((f) => `<span>${f}</span>`).join('<i aria-hidden="true">→</i>')}</p><p class="actions"><a class="btn" href="${href}" data-account>${label}</a></p></div><div><h3>In the guide</h3><ul>${links.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join("")}</ul></div></div></details>`;
  const more = (pic, href, title, text, extra = "") => `<li><a class="card more" href="${href}"${extra}>${icons[pic]}<span><b>${title}</b>${text}</span></a></li>`;
  defs["index.html"] = {
    title: "Home", description: "Connect your website, tools and automations to LydiaCRM.", scripts: ["api-samples.js"],
    body: `<div class="hero"><div class="pitch"><p class="eyebrow">LydiaCRM API and webhooks</p><h1>Connect LydiaCRM to the tools you already use</h1><p>Read and add contacts from your code, turn website forms into leads, and tell n8n, Make or your own server when something happens.</p>
<p class="actions out-only"><a class="btn bright" href="signup.html" data-account>Create a developer account</a><a class="btn ghost" href="quickstart.html">See how it works</a></p>
<p class="actions in-only"><a class="btn bright" href="dashboard.html" data-account>Open your dashboard</a><a class="btn ghost" href="quickstart.html">Make a request</a></p>
<p><button type="button" class="btn find" data-find hidden>${icons.search}Search calls and guides</button></p></div>
<div class="demo">${looseSample(first, "List contacts")}
${codebox("Answer · 200", shown, { label: "Shortened example answer" })}
<p class="small">Fake data, shortened. <a href="api-reference.html#get-contacts">See the full answer</a></p></div></div>
<h2 id="start">Your first answer in three steps</h2>
<ol class="trio"><li><a href="quickstart.html#key"><b>Create a key</b><span>Sign in, or create an account, and make one in your dashboard.</span></a></li><li><a href="quickstart.html#request"><b>Send the request</b><span>Copy the code in one of seven languages. It only reads.</span></a></li><li><a href="quickstart.html#answer"><b>Check the answer</b><span>Status 200 means that it worked. Your contacts are in <code>data</code>.</span></a></li></ol>
<h2 id="tasks">What do you want to do?</h2>
<div class="folds">
${job("contact", "Read and add contacts", "The API, with your own code, n8n or Make", "Look people up, add new ones and see open AI Work. These calls are stable.", ["Your tool", "API key", "Contacts"], ["dashboard.html#new-key", "Create a key"], [["quickstart.html#request", "Read your contacts"], ["quickstart.html#create", "Add a contact"], ["quickstart.html#tools", "Use n8n or Make"]])}
${job("into", "Bring leads in", "Incoming webhooks, with no code", "Give a form or an ad one private address. What it posts becomes a contact and can start an automation.", ["Your form", "Private address", "New contact"], ["dashboard.html#incoming", "Create an incoming address"], [["incoming-webhooks.html#send", "Send a test event"], ["incoming-webhooks.html#duplicates", "Stop duplicates"], ["incoming-webhooks.html#tools", "Use n8n, Make or a website form"]])}
${job("out", "Send updates out", "Outgoing webhooks, from your automations", "Add a step to an automation, and it posts to your own system, signed so that you can check it.", ["Automation", "Signed call", "Your system"], ["dashboard.html#outgoing", "Connect an endpoint"], [["outgoing-webhooks.html#choose", "Choose the step"], ["outgoing-webhooks.html#example", "See what arrives"], ["outgoing-webhooks.html#history", "Check a delivery"]])}
${job("flask", "Work with deals, jobs and invoices", `${beta.length} Beta calls`, "Reach the rest of LydiaCRM. An owner or admin turns Beta on, and each key gets only what you choose.", ["Your tool", "Beta key", "Deals, jobs, invoices"], ["dashboard.html#beta", "Choose Beta"], [["beta.html", "What Beta means"], ["beta.html#try", "Try a call with nothing sent"], ["api-reference.html#beta", "See every Beta call"]])}
</div>
<h2 id="status">What works today</h2>
<ul class="states"><li><span class="pill live">Live workspaces</span><span><a href="api-reference.html#quickstart">${quick.length} Quick Start calls</a>: list, read and create contacts, and list open AI Work.</span></li><li><span class="pill live">Live workspaces</span><span><a href="incoming-webhooks.html">Incoming</a> and <a href="outgoing-webhooks.html">outgoing webhooks</a>. Outgoing ones are sent by automation steps.</span></li><li><span class="pill beta">Beta</span><span><a href="beta.html">${beta.length} Beta calls</a> for deals, tasks, jobs, quotes, invoices and more. An owner or admin turns Beta on first.</span></li></ul>
<h2 id="resources">Browse the API by resource</h2>
<div class="folds">${groups.map(([name, parts]) => `<details name="resource"><summary><span><b>${name}</b><small>${parts.map(esc).join(" · ")}</small></span><span class="count">${parts.reduce((n, f) => n + count(f), 0)}<span class="sr"> calls</span></span></summary><ul class="groups">${parts.map((f) => `<li><a href="api-reference.html#module-${families.indexOf(f) + 1}">${esc(f)}<small>${esc(about[f].purpose)}</small><span>${count(f)} calls</span></a></li>`).join("")}</ul></details>`).join("")}</div>
<h2 id="more">Keys, files and help</h2>
<ul class="cards two">
${more("key", "dashboard.html", "Your dashboard", "Create, rotate or revoke a key, and see webhook deliveries.", " data-account")}
${more("flask", "sandbox.html", "Practise in a sandbox", "A workspace of your own with made-up data, and the address to use.")}
${more("file", "lydiacrm-openapi.json", "Download the OpenAPI file", `Import all ${ops.length} calls into Postman, Insomnia or a code generator.`, " download")}
${more("help", "../docs.html", "Help Centre", "Guides for using LydiaCRM.")}
</ul>
<h2 id="help">Report a problem</h2><p>Sign in to LydiaCRM and choose <b>Feedback</b> in the top bar. Include the request ID and the time, and leave out keys and customer details.</p>`,
  };

  // --------------------------------------------------------- Quick Start
  defs["quickstart.html"] = {
    title: "Quick Start", description: "Create a key, read your contacts, then add one.", scripts: ["api-samples.js"],
    body: `${home("Quick Start")}<h1>Make your first request</h1><p class="lead">All you need is an account. The first request only reads, so it changes nothing.</p>
${aboutBox([["Purpose", 'To get from no key to a first real answer from your own workspace.'], ["Use it when", 'You connect something to LydiaCRM for the first time, or a connection stopped and you want to test it on its own.'], ["How it works", 'You create a key, send one request with it and check the answer. The same key and address then work in your code, in n8n and in Make.']])}
<ol class="steps">
<li><h2 id="key">Create a key</h2><p><a href="signin.html?next=dashboard.html%23new-key" data-account>Sign in</a> with your LydiaCRM email and password, or <a href="signup.html?next=dashboard.html%23new-key" data-account>create an account</a>. You stay signed in. The first time, you also turn on two-step sign-in, which takes about a minute.</p><p>In your dashboard, choose <b>Create a key</b>, give it a name, leave <b>Read contacts</b> ticked and create it.</p><p>The key shows once. Put it in your tool's password store, and never in a web page, a shared document or a chat.</p></li>
<li><h2 id="settings">Set two values</h2><p>The code reads your address and key from the environment, so neither ends up in a file that you share.</p>
${codebox("Terminal", 'export LYDIA_BASE_URL="' + API + '"\nread -rs LYDIA_API_KEY && export LYDIA_API_KEY')}
<p><code>LYDIA_BASE_URL</code> is the address of the API. It is the same for every workspace, and your key decides which workspace answers. After the second line, paste the key and press Enter. It does not show on the screen.</p></li>
<li><h2 id="request">Read your contacts</h2>${looseSample({ ...byId.get("get-contacts"), example: { path: {}, query: { limit: 5 } } }, "List five contacts")}</li>
<li><h2 id="answer">Check the answer</h2><p>Status 200 means that it worked. Your records are in <code>data</code>, and an empty list is a normal answer for a new workspace.</p>
${codebox("Every answer has the same three parts", pretty({ data: [{ id: "11111111-1111-4111-8111-111111111111", name: "Ada Example", email: "ada@example.test" }], error: null, meta: { count: 1 } }))}
<p>This example is shortened. ${link("get-contacts", "The full answer")} is in the reference.</p></li>
</ol>
<h2 id="create">Add a contact</h2><p>This writes to your workspace. Create a second key with <b>Create contacts</b> ticked, and try it in <a href="sandbox.html">your own sandbox</a> first.</p>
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
<h2 id="account">How your account and keys are protected</h2><ul><li>One account opens LydiaCRM and this site. Here you can only manage keys, webhooks and Beta, never your customers' records.</li><li>You stay signed in on your browser until you sign out, or until 90 days pass without a visit. Signing out, changing your password or losing your role ends it at once.</li><li>Making keys needs two-step sign-in, because a key keeps working after you sign out.</li><li>A key shows once, right after you create or rotate it. Revoking or rotating it stops the old one on its next request.</li><li><b>Activity</b> in your dashboard lists who changed a key or a webhook, and when.</li></ul>
<h2 id="next">Next</h2><ul><li><a href="api-reference.html">Look up a call</a> and change its values in Try it.</li><li><a href="sandbox.html">Set up a sandbox</a> to practise without touching real customers.</li><li><a href="incoming-webhooks.html">Receive leads</a> without writing any API code.</li></ul>`,
  };

  // -------------------------------------------------------------- Sandbox
  defs["sandbox.html"] = {
    title: "Sandbox", description: "Practise with made-up data in a workspace of your own, and send real calls from the page.",
    body: `${home("Sandbox")}<h1>Practise in your own sandbox</h1><p class="lead">A sandbox is a second LydiaCRM workspace of yours that holds only made-up data. It answers exactly like a real one, and your customers are never in it.</p>
<p class="actions"><a class="btn" href="signup.html" data-account>Create a sandbox workspace</a><a class="btn quiet" href="api-reference.html#get-contacts">Open a call to try</a></p>
${aboutBox([["Purpose", "To learn a call, or test your code, without touching a real customer."], ["Use it when", "A call saves or changes something, or you build a new connection."], ["How it works", "You create a workspace for practice and make a key in it. Any call with that key stays inside that workspace."]])}
<h2 id="address">The address to use</h2>
${codebox("API address", API)}
<p>It is the same for your sandbox and for your real workspace. <b>The key decides which one answers</b>, so there is no separate sandbox address.</p>
<h2 id="set-up">Set up your sandbox</h2>
<ol class="steps">
<li><h3 id="workspace">Create the workspace</h3><p>If you are signed in, sign out first. Then <a href="signup.html" data-account>create an account</a> with an email address that you don't use for LydiaCRM yet, and name the workspace something clear, such as <b>My sandbox</b>.</p></li>
<li><h3 id="people">Add made-up people</h3><p>Use names that you invent and email addresses that end in <code>@example.test</code>. Nobody owns those, so no real person can get a message.</p></li>
<li><h3 id="keys">Make a key there</h3><p>In the dashboard of that workspace, <a href="dashboard.html#new-key" data-account>create a key</a>. For Beta calls, <a href="dashboard.html#beta" data-account>turn on Beta</a> first, then make a Beta key. Put <b>sandbox</b> in the name, so that you never mix it up with a real one.</p></li>
<li><h3 id="send">Send your first call</h3><p>Open <a href="api-reference.html#get-contacts">List contacts</a>, choose <b>Try it</b>, then <b>Send with my key</b>. Paste the key and send. The address is already set.</p></li>
</ol>
<h2 id="ways">Three ways to try a call</h2>${table("Ways to try a call", ["Way", "What happens", "Good for"], [
      ["<b>Simulate</b>", "Nothing is sent. You see the example answer.", "Seeing the shape of an answer. No account needed."],
      ["<b>Send with a sandbox key</b>", "A real call, saved in your sandbox only.", "Learning a call and testing your code."],
      ["<b>Send with a real key</b>", "A real call on your real customers.", "A last check before you go live."],
    ])}
<h2 id="ids">Where IDs come from</h2><p>Examples use made-up IDs, so a call on one record answers 404 until you use a real ID. List first, then copy the <code>id</code>: ${link("get-contacts", "List contacts")} gives a contact ID, and ${link("get-pipelines", "List pipelines")} gives pipeline and stage IDs.</p>
<h2 id="limits">What a sandbox can and can't do</h2><ul><li>It is free for 14 days and needs no card. After that you can still read what is in it, but adding or changing anything needs a plan.</li><li>During those 14 days it holds up to 500 contacts, one pipeline and one automation.</li><li>It starts with no customers, and with no phone number, mailbox or calendar connected. Leave those out unless you want to test them.</li></ul>
<h2 id="live">Go live</h2><ol><li>Sign in to your real workspace, and make a new key with only the permissions that you need.</li><li>Swap the key in your tool. The address stays the same.</li><li>Send a call that only reads first, then one that saves.</li><li>Revoke the sandbox key when you no longer need it.</li></ol>`,
  };

  // -------------------------------------------------------- API reference
  const words = (o) => [o.id, o.title, o.path, o.family, o.scope, o.use, o.purpose, o.method].join(" ").toLowerCase();
  const tree = `<h2>Calls</h2><nav class="tree" aria-label="API calls">${families.map((f) => `<details><summary><span>${esc(f)}</span><small>${count(f)}</small></summary>${ops.filter((o) => o.family === f).map((o) => `<a href="#${o.id}">${verb(o.method)}<span>${esc(o.title)}</span></a>`).join("")}</details>`).join("")}</nav>`;
  const tester = `<dialog id="tester" aria-labelledby="t-title"><form id="t-form" novalidate>
<div class="t-head"><h2 id="t-title" tabindex="-1">Try it</h2><button type="button" class="btn plain icon-btn" id="t-close" aria-label="Close Try it">${X}</button></div>
<div class="t-grid"><div>
<p><code id="t-route"></code></p>
<fieldset class="box"><legend class="sr">What should happen</legend>
<label class="choice"><input type="radio" name="t-mode" value="simulate" checked><span>Simulate<small>Nothing is sent. You see the example answer from the reference.</small></span></label>
<label class="choice"><input type="radio" name="t-mode" value="send"><span>Send with my key<small>A real call. It reaches the workspace that the key belongs to, so use one from <a href="sandbox.html">your sandbox</a> to practise.</small></span></label></fieldset>
<details class="box" id="t-connect" open hidden><summary>Address and key</summary>
<div class="field"><span class="lab">Address</span><div class="given"><code>${API}</code></div><small>Already set. It is the same for every workspace, and your key decides which one answers.</small></div>
<div class="field"><label for="t-key" id="t-key-label">Your key</label><input id="t-key" type="password" autocomplete="off" aria-describedby="t-key-about t-key-err"><small id="t-key-about">Needs the permission <code id="t-scope"></code>. No key yet? <a id="t-make" href="dashboard.html#new-key" target="_blank" rel="noopener" data-account>Create one</a>. The key stays on this page until you close this window. It is not saved, and it never appears in the code.</small><span class="err" id="t-key-err"></span></div></details>
<details class="box" id="t-path-box" open><summary>Path parameters</summary><p class="muted" id="t-ids" hidden>These are example IDs. For a real answer, use an ID from your own workspace. A call that lists records gives you one.</p><div id="t-path"></div></details>
<details class="box" id="t-query-box" open><summary>Query parameters</summary><div id="t-query"></div><details id="t-more-box"><summary></summary><div id="t-more"></div></details></details>
<details class="box" id="t-body-box" open><summary>Body</summary><div class="field"><label for="t-body">JSON</label><textarea id="t-body" rows="12" spellcheck="false" aria-describedby="t-body-err"></textarea><span class="err" id="t-body-err"></span></div><div class="field"><label for="t-add">Add an optional field</label><select id="t-add"></select></div></details>
<p class="err" id="t-warn" role="status"></p>
<div id="t-write" hidden><label class="choice"><input type="checkbox" id="t-confirm" aria-describedby="t-confirm-err"><span>I know that this saves a real change in the workspace of this key</span></label><span class="err" id="t-confirm-err"></span></div>
<div class="actions"><button type="submit" class="btn" id="t-send">Simulate</button><span id="t-status" role="status"></span></div>
</div><div>
${codebox("Your request", "", { label: "Code for your request" })}
<section class="result" id="t-result" aria-label="Answer"></section>
</div></div></form></dialog>`;
  defs["api-reference.html"] = {
    title: "API Reference", description: `All ${ops.length} API calls with fields, limits, errors and code in seven languages.`, wide: true, sideExtra: tree,
    scripts: ["api-samples.js", "api-contracts.js", "api-answers.js"], after: ["api-reference.js", "api-tester.js"],
    body: `<section id="operations" class="dir" aria-label="All API calls">${home("API Reference")}<h1>API Reference</h1><p class="lead">Every call with its own fields, limits, errors and code in seven languages. ${quick.length} are Quick Start, for every workspace, and ${beta.length} are Beta, for workspaces that <a href="beta.html#start">turn Beta on</a>.</p>
${aboutBox([["Purpose", 'To look up exactly what each call needs and what it gives back.'], ["Use it when", 'You know what you want to do and need the address, the fields or the code for it.'], ["How it works", 'Search or filter the list, then open a call. Each one starts with its purpose, then lists its fields and errors, with code beside them.']])}
<p>Every address starts with <code>${API}</code>. New here? <a href="quickstart.html">Make your first request</a>.</p>
<div class="tools" hidden><label for="api-find">Search<input id="api-find" type="search" autocomplete="off" placeholder="Contact, quote, /jobs…"></label><label for="api-stage">Status<select id="api-stage" data-pick="Status"><option value="all">All</option><option value="quickstart">Quick Start</option><option value="beta">Beta</option></select></label><label for="api-method">Method<select id="api-method" data-pick="Method"><option value="all">All</option>${["GET", "POST", "PUT", "PATCH"].map((m) => `<option>${m}</option>`).join("")}</select></label></div>
<p id="api-count" role="status" class="muted"></p>
<p id="api-empty" hidden>No call matches. <button type="button" class="btn quiet small" id="api-reset">Clear the filters</button></p>
${families.map((f, i) => `<details data-group id="module-${i + 1}"><summary><h2>${esc(f)}<span>${count(f)} operations</span></h2></summary><p class="about-group"><b>${esc(about[f].purpose)}</b> ${esc(about[f].how)}</p><ul>${ops.filter((o) => o.family === f).map((o) => `<li data-op data-stage="${o.stage}" data-method="${o.method}" data-words="${esc(words(o))}"><a href="#${o.id}">${verb(o.method)}<b>${esc(o.title)}</b>${stagePill(o)}<code>${esc(o.path)}</code><small>${esc(o.purpose)}</small></a></li>`).join("")}</ul></details>`).join("\n")}</section>
<section id="details" aria-label="API call">${ops.map(article).join("\n")}</section>
${tester}`,
  };

  // ---------------------------------------------------------------- Beta
  defs["beta.html"] = {
    title: "Beta", description: `How to use the ${beta.length} Beta calls in your workspace, and what a Beta key can reach.`,
    body: `${home("Beta")}<h1>Beta API</h1><p class="lead">${beta.length} calls for deals, tasks, requests, jobs, quotes, invoices and automations. They work in your own workspace once an owner or admin turns Beta on.</p>
${aboutBox([["Purpose", 'To run more of LydiaCRM from your own code, n8n or Make: deals, tasks, jobs, quotes and invoices.'], ["Use it when", 'The four Quick Start calls are not enough for what you want to connect.'], ["How it works", 'You turn Beta on for the workspace, then make a Beta key that does only what you choose.']])}
${note("<p><b>Beta calls work on your real data.</b> A record that a call creates or changes is a real one, and it can start your own automations, so <a href=\"sandbox.html\">practise in a sandbox</a> first. Beta calls can also still change, so check the reference before you rely on one.</p>", "warn")}
<div class="actions"><a class="btn" href="dashboard.html#beta" data-account>Turn on Beta</a><a class="btn quiet" href="api-reference.html#beta">Browse the ${beta.length} Beta calls</a></div>
<h2 id="start">Turn Beta on</h2>
<ol><li>Sign in as the owner or an admin, and open <a href="dashboard.html#beta" data-account>Beta</a> in your dashboard.</li><li>Choose <b>Turn on Beta</b>. If you have branches, you can pick the ones that Beta keys may reach.</li><li>Make a Beta key. For each part of LydiaCRM, choose <b>Read</b> or <b>Read and change</b>, or open it and tick single calls.</li><li>Copy the key into your tool's password store. It shows once.</li><li>Send <a href="api-reference.html#get-pipelines">List pipelines</a> first. It only reads.</li></ol>
<p>To stop, open the three dots in the same place and choose <b>Turn off Beta</b>. Every Beta key of the workspace stops on its next call, and Quick Start keys keep working.</p>
<h2 id="try">Three calls to start with</h2><ul class="cards three">
${card("api-reference.html#get-pipelines", "List pipelines", "See your sales stages and their IDs, which the deal calls need.")}
${card("api-reference.html#post-quotes", "Create a quote", "Draft a priced quote from another system. It is not sent to the customer.")}
${card("api-reference.html#get-visits-due", "List repeat visits that could not be booked", "Find the visits in a series that clash and need a person.")}</ul>
<p>To look before you use a key, choose <b>Try it</b> on any call. It starts in Simulate, which sends nothing and shows the example answer. To send real calls without touching your customers, <a href="sandbox.html">practise in a sandbox</a>.</p>
<h2 id="keys">How Beta keys differ</h2>${table("Quick Start and Beta keys", ["", "Quick Start", "Beta"], [
      ["Starts with", "<code>lyd_</code>", "<code>lydb_</code>"], ["Works in", "Every live workspace", "Workspaces that turned Beta on"], ["Reaches", `The ${quick.length} Quick Start calls that you tick`, "The exact Beta calls and branches that you tick"], ["Lasts", "Until you revoke it", "1 to 90 days, as you choose"], ["Stops when", "You revoke or rotate it", "You revoke or rotate it, it expires, or the workspace turns Beta off"],
    ])}
<h2 id="refusals">Two calls that refuse on purpose</h2><p>${refused.map((o) => link(o.id)).join(" and ")} always answer 403 to an API key. A visit is proof that work was done, so a signed-in team member records it. The reference still describes both calls, so that you can plan around them.</p>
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
<p class="actions"><a class="btn" href="dashboard.html#incoming" data-account>Create an incoming address</a><a class="btn quiet" href="#send">Send a test event</a></p>
${aboutBox([["Purpose", 'To bring leads and events into LydiaCRM the moment that they happen.'], ["Use it when", 'Another tool can post JSON to an address, but you do not want to write API code.'], ["How it works", 'The tool posts to your address. LydiaCRM checks for a repeat, finds or creates the contact, and starts your automation.']])}
<ol class="flow"><li><b>Your tool</b><span>Posts JSON to the address</span></li><li><b>LydiaCRM</b><span>Checks for a repeat, then finds or creates the contact</span></li><li><b>Your automation</b><span>Starts on Webhook received</span></li></ol>
<ol class="steps">
<li><h2 id="create">Create the address</h2><p>Open <a href="dashboard.html#incoming" data-account>Incoming webhooks</a> in your dashboard. Name it after the tool that will use it, then copy the address.</p>${note("<p><b>The address is the password.</b> Anyone who has it can add contacts. Keep it on a server or in your tool, not in the code of a public web page. If it leaks, delete it and create another.</p>", "warn")}</li>
<li><h2 id="automation">Choose what it starts</h2><p>In LydiaCRM, create an automation with the trigger <b>Webhook received</b> and pick this webhook. For a first test, add one harmless step, such as adding a tag. If you skip this, the contact is still saved.</p></li>
<li><h2 id="send">Send a test event</h2>${looseSample(incoming, "Send an event")}</li>
<li><h2 id="check">Check that it arrived</h2><p>In your dashboard, open the three dots beside the webhook and choose <b>History</b>. Then check the contact and the automation run in LydiaCRM.</p>${codebox("First answer · 200", pretty({ data: { received: true, contact_id: "11111111-1111-4111-8111-111111111111" }, error: null, meta: null }))}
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
      ["<b>400</b> <code>invalid_json</code>", "The body is not JSON, or is over 128 KiB.", "Check the JSON and its size. Sending the same body again will not help."], ["<b>404</b> <code>not_found</code>", "There is no webhook at this address, or it was deleted.", "Copy the address again from your dashboard."],
      ["<b>410</b> <code>inactive</code>", "The webhook is turned off.", "Create a new one."], ["<b>429</b> <code>rate_limited</code>", "Over 120 posts in a minute from one address.", "Wait a minute, then send again with the same key."], ["<b>500</b>", "Nothing was saved.", "Send again with the same key."],
    ])}
<h2 id="tools">Use n8n or Make</h2><ul class="cards two"><li class="card"><h3>n8n</h3><p>Add an <b>HTTP Request</b> node with POST and the address. Send a JSON body and add an <code>Idempotency-Key</code> header that holds the ID of your item.</p></li><li class="card"><h3>Make</h3><p>Add an <b>HTTP</b> module with POST and the address. Choose JSON as the body type and add the <code>Idempotency-Key</code> header.</p></li></ul>
<h2 id="signature">Is there a signature?</h2><p>No. LydiaCRM does not check a signature on incoming posts, so the private address is the only protection. Treat what arrives as unchecked, and do not let it start a payment or a bulk message by itself.</p>`,
  };

  // --------------------------------------------------- Outgoing webhooks
  const verify = Object.fromEntries(Object.entries({ curl: "curl.sh", python: "python.py", node: "node.mjs", php: "php.php", go: "go.go", java: "java.java", ruby: "ruby.rb" }).map(([k, f]) => [k, fs.readFileSync(path.join(__dirname, "verify", f), "utf8").trimEnd()]));
  const sent = { account_id: "00000001-0000-4000-8000-000000000001", contact: { address: { city: null, country: null, line1: null, line2: null, line3: null, postal_code: null, region: null }, company: null, custom_fields: {}, email: "ada@example.test", id: "11111111-1111-4111-8111-111111111111", name: "Ada Example", phone: null, tag: "vip", tags: ["website-lead", "vip"], trigger: "tag_added" }, contact_id: "11111111-1111-4111-8111-111111111111", event: "automation.webhook", sent_at: "2026-12-24T09:35:20Z" };
  defs["outgoing-webhooks.html"] = {
    title: "Outgoing Webhooks", description: "Have an automation post to your system, check the signature and handle retries.", scripts: ["api-samples.js"],
    body: `${home("Outgoing Webhooks")}<h1>Outgoing webhooks</h1><p class="lead">Add a step to an automation, and LydiaCRM posts JSON to n8n, Make or your own server when the automation reaches it.</p>
<p class="actions"><a class="btn" href="dashboard.html#outgoing" data-account>Connect an endpoint</a><a class="btn quiet" href="#example">See what arrives</a></p>
${aboutBox([["Purpose", 'To tell another system when something happens in LydiaCRM.'], ["Use it when", 'Your own system must act on a change, such as a won deal, without asking the API again and again.'], ["How it works", 'An automation reaches the step and posts JSON to your address. Your server checks the signature, saves the event and answers.']])}
${note("<p>You decide in the automation what sets it off, such as a new tag, a form or a deal that moves. There is no separate list of events to subscribe to.</p>")}
<h2 id="choose">Choose the step</h2>${table("The two steps that post to your system", ["", "Connected-app request", "Send a webhook"], [
      ["Address", "The endpoint that you connect in your dashboard", "Typed into the step"], ["Signing secret", "The one that you enter in your dashboard", "The one that you enter in your dashboard. Without one there, LydiaCRM signs with a secret of its own that you cannot check."],
      ["Body", "The fields that you choose in the step", "The contact, or your own JSON"], ["If your server fails", "Sent once. Check your server before you run it again.", "Sent up to 3 times"], ["Shown in Delivery history", "Yes", "Yes"],
    ])}
<p>Use <b>Send a webhook</b> when you want retries. Use <b>Connected-app request</b> when a repeat would do harm, because it is sent once. Enter a signing secret in your dashboard first, so that you can check calls from both.</p>
<ol class="steps">
<li><h2 id="connect">Connect your endpoint</h2><p>Open <a href="dashboard.html#outgoing" data-account>Outgoing webhooks</a> in your dashboard. Enter an <code>https://</code> address that you control and a long random signing secret. Keep the same secret on your server as <code>LYDIA_SIGNING_SECRET</code>.</p>${codebox("Make a signing secret", "openssl rand -hex 32")}<p>In n8n, use the address of a <b>Webhook</b> node. In Make, use a <b>Custom webhook</b>. Addresses on a private network are refused.</p></li>
<li><h2 id="step">Add the step</h2><p>In LydiaCRM, open an automation, add <b>Connected-app request</b> and pick your connection. Use made-up contacts while you test.</p></li>
<li><h2 id="receive">Answer quickly</h2><p>Check the signature, save the event, and answer with any 2xx status within 10 seconds. Do slow work afterwards.</p></li>
</ol>
<h2 id="example">What arrives</h2>
${codebox("Headers", "Content-Type: application/json\nUser-Agent: Lydia-CRM-Webhook/1\nX-Lydia-Timestamp: 1798104920\nX-Lydia-Signature: sha256=<64 hexadecimal characters>\nX-Lydia-Event-Id: evt_22222222222242228222222222222222\nX-Lydia-Delivery-Attempt: 1")}
${codebox("Body of Send a webhook", pretty(sent))}
<p>This example is shortened. <code>contact</code> holds the whole contact, plus the trigger and what set it off. The last two headers come with Send a webhook only. The body of a Connected-app request is the object that you build in the step, with nothing added.</p>
<h2 id="signature">Check the signature</h2><p>The signature is an HMAC-SHA256 of the timestamp, a full stop and the raw body. Use the body exactly as it arrived, before anything parses it. Refuse a call that is more than 5 minutes old, so that a copied call cannot be sent again later.</p>
${languages("Check that a call is genuine", verify)}
<p>This works for both steps once you have entered a signing secret in your dashboard. If you leave it empty, Send a webhook still carries a signature, but LydiaCRM made it with a secret of its own, so you cannot check it. A Connected-app request then has none.</p>
<h2 id="retries">Retries</h2>${table("What each step does with your answer", ["Your answer", "Send a webhook", "Connected-app request"], [
      ["Any 2xx", "Delivered", "Delivered"], ["4xx", "Failed at once, with no retry", "Failed at once"], ["5xx, or nothing within 10 seconds", "Tried again after about 5 seconds, then after about 10 more. After 3 attempts it is marked as failed.", "Failed at once. Check whether your server did the work before you run it again."],
    ])}
<h2 id="duplicates">Handle duplicates</h2><p>If your answer gets lost, the same event can arrive twice. For Send a webhook, <code>X-Lydia-Event-Id</code> stays the same on every attempt, so save it and skip an ID that you have handled. The signature does not cover this header. <code>X-Lydia-Delivery-Attempt</code> counts the attempts. A Connected-app request is sent once and has no event ID, so add your own to its body, such as an order number.</p>
<h2 id="history">Check a delivery</h2><p><a href="dashboard.html#outgoing" data-account>Outgoing webhooks</a> in your dashboard shows the newest deliveries of both steps. For the other steps of the same run, open the automation in LydiaCRM.</p>
${table("Example outcomes", ["Outcome", "Detail", "What it means"], [["Succeeded", "Step executed", "Your server answered with a 2xx status."], ["Failed", "the receiving address refused the call (status 400)", "Your server said no. Fix the address or the body, then run the automation again."], ["Failed", "the receiving address had a server error (status 500); server errors are retried up to 3 times", "All 3 attempts failed. Look at your server's log."]])}
<h2 id="problems">Common problems</h2>${table("Problems and fixes", ["What you see", "Likely cause", "Fix"], [
      ["The signature never matches", "The body was parsed and written out again, or no signing secret is entered in your dashboard", "Use the raw body, and enter the same secret in your dashboard and on your server"], ["The signature matches only sometimes", "Your server's clock is off by over 5 minutes", "Turn on automatic time"], ["Nothing arrives", "The automation is off, or its trigger did not fire", "Open the automation's runs first"], ["Blocked as a private network", "The address is not public", "Use a public https:// address"], ["The endpoint did not respond within 10 seconds", "Your server does the work before it answers", "Save the event, answer, then do the work"],
    ])}`,
  };

  // ------------------------------------------------------------- the account
  const noScript = '<noscript><div class="note warn"><p>Turn on JavaScript to sign in. Do not type a password before then.</p></div></noscript>';
  const field = (id, label, attrs, hint = "") => `<div class="field"><label for="${id}">${label}</label><input id="${id}" ${attrs} required>${hint && `<small>${hint}</small>`}</div>`;
  const problem = '<p class="form-error" role="alert"></p>';
  // The first step, the code, and a set-up that the workspace asks for.
  const otherSteps = `<form id="code-form" method="post" novalidate hidden>${field("code", "The 6 digits from your authenticator app", 'name="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="14" data-need="Type the code from your app."', "No phone at hand? Use one of your recovery codes.")}
${problem}<button type="submit" class="btn wide" data-busy="Checking…" disabled>Continue</button><p class="under"><button type="button" class="link" id="code-back">Use another account</button></p></form>
<div id="setup-step" hidden><div id="setup-box"></div></div>`;
  const door = { frame: "door", noindex: true, after: ["account-forms.js", "signin.js"] };
  defs["signin.html"] = {
    ...door, title: "Sign in", description: "Sign in to LydiaCRM Developers.",
    body: `<h1 tabindex="-1">Sign in</h1>${noScript}
<div id="first-step"><p class="lead">Use the same email and password as in LydiaCRM.</p>
<form id="signin-form" method="post" novalidate>
${field("email", "Email", 'name="email" type="email" autocomplete="username" data-need="Enter your email address."')}
${field("password", "Password", 'name="password" type="password" autocomplete="current-password" data-need="Enter your password."')}
<div class="between"><label class="tick"><input type="checkbox" name="stay" checked><span>Keep me signed in</span></label><a href="https://lydiacrm.duckdns.org/forgot-password">Forgot password?</a></div>
${problem}<button type="submit" class="btn wide" data-busy="Signing in…" disabled>Sign in</button></form>
<p class="under">New here? <a href="signup.html" data-carry>Create a developer account</a></p></div>
${otherSteps}`,
  };
  defs["signup.html"] = {
    ...door, title: "Create an account", description: "Create a LydiaCRM developer account.",
    body: `<h1 tabindex="-1">Create a developer account</h1>${noScript}
<div id="first-step"><p class="lead">You get your own LydiaCRM workspace to build against, free for 14 days. No card needed.</p>
<form id="signup-form" method="post" novalidate>
${field("name", "Your name", 'name="name" autocomplete="name" maxlength="120" data-need="Enter your name."')}
${field("account_name", "Company or project", 'name="account_name" autocomplete="organization" maxlength="120" data-need="Name your company or project."', "This names your workspace. You can change it later.")}
${field("email", "Email", 'name="email" type="email" autocomplete="username" data-need="Enter a full email address, such as you@company.com."')}
${field("password", "Password", 'name="password" type="password" autocomplete="new-password" minlength="8" data-need="Choose a password of at least 8 characters."', "At least 8 characters.")}
${problem}<button type="submit" class="btn wide" data-busy="Creating your account…" disabled>Create account</button>
<p class="fine">By creating an account you agree to the <a href="../terms.html">Terms of Service</a> and <a href="../privacy.html">Privacy Policy</a>.</p></form>
<p class="under">Already use LydiaCRM? <a href="signin.html" data-carry>Sign in</a>. You don't need a second account.</p></div>
${otherSteps}`,
  };
  defs["dashboard.html"] = {
    title: "Dashboard", description: "Your API keys, webhooks and Beta calls.", frame: "dashboard", noindex: true, scripts: ["api-contracts.js"], after: ["account-forms.js", "dashboard.js"],
    body: `${noScript}<div id="view" aria-busy="true"><h1 class="sr">Dashboard</h1><p class="sr">Opening your dashboard…</p><div class="bones"><div aria-hidden="true"><span class="bone title"></span><span class="bone w50"></span><div class="cards stats"><div class="card stat"><span class="bone w50"></span><span class="bone num"></span><span class="bone w70"></span></div><div class="card stat"><span class="bone w50"></span><span class="bone num"></span><span class="bone w70"></span></div><div class="card stat"><span class="bone w50"></span><span class="bone num"></span><span class="bone w70"></span></div><div class="card stat"><span class="bone w50"></span><span class="bone num"></span><span class="bone w70"></span></div></div><div class="cards three"><div class="card"><span class="bone w40"></span><span class="bone w70"></span></div><div class="card"><span class="bone w40"></span><span class="bone w70"></span></div><div class="card"><span class="bone w40"></span><span class="bone w70"></span></div></div></div></div></div>\n<div id="toast" class="toast" role="status" hidden></div>`,
  };
  // The old address of the dashboard. Links to it, with their # part, still work.
  defs["manage.html"] = {
    title: "Manage", description: "Keys and webhooks are in your dashboard now.", frame: "door", noindex: true, after: ["manage.js"],
    body: `<h1>Manage is now your dashboard</h1><p class="lead">Your keys and webhooks are all there.</p><p><a class="btn wide" id="moved" href="dashboard.html" data-account>Open the dashboard</a></p>`,
  };
  return defs;
};
