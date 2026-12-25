// Try it: fill in a request, see the code, then simulate it or send it to a
// SANDBOX. It cannot call a live workspace:
//   - sandboxAddress() accepts only sandbox hosts, and the page's Content
//     Security Policy blocks every other address in the browser itself;
//   - simulation is the default and is labelled as such in the answer;
//   - a call that writes needs a tick first, every time the dialog opens;
//   - the key stays in this page's memory. It is never stored, logged, put in
//     a URL or copied into the code samples.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.LydiaTester = api; api.mount(root); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/;

  // ------------------------------------------------------------- the rules
  function sandboxAddress(text) {
    let u; try { u = new URL(String(text).trim()); } catch { return { error: "Enter the sandbox address, starting with https://" }; }
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    if (/lydiacrm/i.test(u.hostname)) return { error: "That is a live address. Try it sends to a sandbox only." };
    if (!local && !/^[a-z0-9-]+\.app\.github\.dev$/i.test(u.hostname)) return { error: "Try it accepts a sandbox on app.github.dev, or one on this computer." };
    if (u.protocol !== "https:" && !local) return { error: "The sandbox address must start with https://" };
    if (u.username || u.password) return { error: "Leave user names and passwords out of the address." };
    return { origin: u.origin };
  }
  function checkKey(contract, key) {
    if (!key) return "Enter a sandbox key.";
    if (contract.stage === "beta" && !key.startsWith("lydb_")) return "This call needs a Beta key, which starts with lydb_.";
    if (contract.stage !== "beta" && !/^lyd_/.test(key)) return "This call needs a Quick Start key, which starts with lyd_.";
    return /^lydb?_[A-Za-z0-9_-]{10,200}$/.test(key) ? "" : "This key is not complete. Copy it again.";
  }
  const list = (a) => (a.length > 1 ? a.slice(0, -1).join(", ") + " or " + a[a.length - 1] : String(a[0]));
  function checkValue(field, value, at) {
    const bad = (m) => [{ at, message: m }];
    if (value === null) return field.nullable || !field.required ? [] : bad("Needs a value.");
    const t = field.type;
    if (t === "integer" || t === "number") {
      if (typeof value !== "number" || !Number.isFinite(value) || (t === "integer" && !Number.isInteger(value))) return bad(t === "integer" ? "Use a whole number." : "Use a number.");
      if (field.min !== undefined && value < field.min) return bad("Use " + field.min + " or more.");
      if (field.max !== undefined && value > field.max) return bad("Use " + field.max + " or less.");
      return [];
    }
    if (t === "boolean") return typeof value === "boolean" ? [] : bad("Use true or false.");
    if (t === "object") {
      if (typeof value !== "object" || Array.isArray(value)) return bad("Use a JSON object.");
      return field.items ? checkObject(field.items, value, at).errors : [];
    }
    if (t === "array" || t.endsWith("[]")) {
      if (!Array.isArray(value)) return bad("Use a JSON list.");
      if (field.required && !value.length) return bad("Add at least one item.");
      if (t === "array") return value.flatMap((v, i) => (v && typeof v === "object" && !Array.isArray(v) ? checkObject(field.items, v, `${at}[${i}]`).errors : [{ at: `${at}[${i}]`, message: "Use a JSON object." }]));
      return value.flatMap((v, i) => checkValue({ type: t.slice(0, -2), required: true }, v, `${at}[${i}]`));
    }
    if (typeof value !== "string") return bad("Use text.");
    if (field.required && !value.trim()) return bad("Needs a value.");
    if (!value) return [];
    if (t === "uuid" && !UUID.test(value)) return bad("Use a full ID, like 11111111-1111-4111-8111-111111111111.");
    if (t === "date-time" && (!TIME.test(value) || Number.isNaN(Date.parse(value)))) return bad("Use a time with a zone, like 2030-01-16T09:00:00Z.");
    if (t === "date" && (!/^\d{4}-\d\d-\d\d$/.test(value) || Number.isNaN(Date.parse(value)))) return bad("Use a date, like 2030-01-16.");
    if (field.enum) { const wrong = (field.multi ? value.split(",").map((v) => v.trim()) : [value]).filter((v) => !field.enum.includes(v)); if (wrong.length) return bad("Use " + list(field.enum) + "."); }
    if (field.maxLength && value.length > field.maxLength) return bad("Use " + field.maxLength + " characters or fewer.");
    if (field.minLength && value.trim().length < field.minLength) return bad("Use " + field.minLength + " characters or more.");
    return [];
  }
  function checkObject(fields, value, prefix) {
    const errors = [], unknown = [], known = new Map(fields.map((f) => [f.name, f]));
    for (const f of fields) {
      const at = prefix ? prefix + "." + f.name : f.name;
      if (value[f.name] === undefined) { if (f.required) errors.push({ at, message: "This field is required." }); } else errors.push(...checkValue(f, value[f.name], at));
    }
    for (const k of Object.keys(value)) if (!known.has(k)) unknown.push(prefix ? prefix + "." + k : k);
    return { errors, unknown };
  }
  // Text from an input box, as the value that the field holds.
  function read(field, text) {
    if (field.type === "integer" || field.type === "number") return text.trim() === "" ? undefined : Number(text);
    if (field.type === "boolean") return text === "" ? undefined : text === "true";
    return text === "" ? undefined : text;
  }
  function validate(contract, input) {
    const errors = [], warnings = [];
    for (const p of contract.pathParams) errors.push(...(input.path[p.name] ? checkValue(p, input.path[p.name], "path." + p.name) : [{ at: "path." + p.name, message: "This field is required." }]));
    for (const f of contract.query) if (input.query[f.name] !== undefined) errors.push(...checkValue(f, input.query[f.name], "query." + f.name));
    if (contract.body) {
      let body; try { body = JSON.parse(input.bodyText); } catch (e) { errors.push({ at: "body", message: "This is not valid JSON: " + e.message }); }
      if (body !== undefined) {
        if (!body || typeof body !== "object" || Array.isArray(body)) errors.push({ at: "body", message: "The body must be a JSON object." });
        else { const r = checkObject(contract.body, body, ""); errors.push(...r.errors.map((x) => ({ at: "body", message: x.at + ": " + x.message }))); r.unknown.forEach((k) => warnings.push(`${k} is not a field of this call.`)); input.body = body; }
      }
    }
    return { errors, warnings };
  }
  function urlOf(contract, input, origin) {
    const p = contract.path.replace(/\{(\w+)\}/g, (_m, n) => encodeURIComponent(input.path[n])), q = new URLSearchParams();
    for (const [k, v] of Object.entries(input.query)) if (v !== undefined) q.set(k, String(v));
    return origin + p + (String(q) ? "?" + q : "");
  }
  async function send(contract, input, { origin, key, fetcher = fetch, now = () => performance.now() }) {
    const headers = { Accept: "application/json", Authorization: "Bearer " + key };
    if (contract.body) headers["Content-Type"] = "application/json";
    const started = now(), stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
    try {
      const r = await fetcher(urlOf(contract, input, origin), { method: contract.method, headers, body: contract.body ? JSON.stringify(input.body) : undefined, credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer", signal: stop.signal });
      const type = r.headers.get("content-type") || "", text = /json|text/.test(type) ? await r.text() : "", ms = Math.round(now() - started);
      const out = { status: r.status, ok: r.ok, ms, requestId: r.headers.get("x-request-id") || "", type };
      if (/text\/html/.test(type)) return { ...out, ok: false, text: "The address answered with a web page, not with the API. Check that the sandbox is running and that you opened its address once." };
      if (!text) return { ...out, text: r.ok ? `A file came back (${type || "unknown type"}). It is not shown here.` : "The answer has no text." };
      try { return { ...out, text: JSON.stringify(JSON.parse(text), null, 2).slice(0, 200000) }; } catch { return { ...out, text: text.slice(0, 200000) }; }
    } catch (e) {
      return { failed: true, ms: Math.round(now() - started), text: e.name === "AbortError" ? "No answer after 30 seconds. For a write, check whether it was saved before you send it again." : "The browser got no answer. The sandbox may be stopped, or it may not accept this site yet." };
    } finally { clearTimeout(timer); }
  }
  // The documented answer. It never claims a time or a request ID.
  function simulate(contract, answers) {
    const a = answers[contract.id];
    return { simulated: true, status: contract.status, text: a ? JSON.stringify(a, null, 2) : "This call answers with a file." };
  }
  const NAMES = { 200: "OK", 201: "Created", 400: "Bad request", 401: "Unauthorized", 402: "Payment required", 403: "Forbidden", 404: "Not found", 409: "Conflict", 413: "Too large", 429: "Too many requests", 500: "Server error", 502: "Bad gateway", 503: "Unavailable" };

  // ------------------------------------------------------------ the dialog
  function mount(win) {
    const doc = win.document, dialog = doc.getElementById("tester"); if (!dialog || !dialog.showModal) return;
    const contracts = new Map((win.LydiaContracts || []).map((c) => [c.id, c])), S = win.LydiaSamples, P = win.LydiaPortal;
    const $ = (s) => dialog.querySelector(s);
    const el = (tag, attrs = {}, ...kids) => { const n = doc.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (v === false || v == null) continue; if (k in n && k !== "list" && typeof v !== "string") n[k] = v; else n.setAttribute(k, v); } n.append(...kids); return n; };
    let c = null, busy = false, turn = 0;
    const code = P.picker($(".codebox"), (lang) => (c ? S.build(c, lang, current()) : ""));

    function fieldRow(kind, f) {
      const id = `t-${kind}-${f.name}`, about = [f.type + (f.multi ? ", separated by commas" : ""), f.default !== undefined ? "default " + f.default : "", f.max !== undefined ? `${f.min ?? 0} to ${f.max}` : ""].filter(Boolean).join(" · ");
      let input;
      if ((f.enum && !f.multi) || f.type === "boolean") { input = el("select", { id }); input.append(el("option", { value: "" }, "Not sent"), ...(f.enum || ["true", "false"]).map((v) => el("option", { value: v }, v))); } else input = el("input", { id, autocomplete: "off", spellcheck: false, inputmode: f.type === "integer" ? "numeric" : null });
      input.dataset.kind = kind; input.dataset.name = f.name; input.setAttribute("aria-describedby", id + "-about " + id + "-err");
      const label = el("label", { for: id }, f.name); label.append(el("span", { class: f.required ? "req" : "opt" }, f.required ? "required" : "optional"));
      return el("div", { class: "field" }, label, input, el("small", { id: id + "-about" }, f.description + (f.multi && f.enum ? " " + f.enum.join(", ") + "." : "") + " (" + about + ")"), el("span", { class: "err", id: id + "-err" }));
    }
    const inputs = () => [...dialog.querySelectorAll("[data-kind]")];
    function current() {
      const out = { path: {}, query: {}, bodyText: c.body ? $("#t-body").value : "" };
      for (const i of inputs()) { const f = (i.dataset.kind === "path" ? c.pathParams : c.query).find((x) => x.name === i.dataset.name), v = read(f, i.value); if (v !== undefined) out[i.dataset.kind][f.name] = v; }
      if (c.body) { try { out.body = JSON.parse(out.bodyText); } catch { out.body = c.example.body; } }
      return out;
    }
    const mode = () => $("input[name=t-mode]:checked").value;
    function refresh() {
      if (!c) return;
      const live = mode() === "sandbox", writes = c.method !== "GET";
      $("#t-connect").hidden = !live; $("#t-write").hidden = !(live && writes);
      $("#t-send").textContent = live ? "Send to the sandbox" : "Simulate";
      code.code.textContent = code.text(P.language);
    }
    function clearErrors() { dialog.querySelectorAll(".err").forEach((n) => { n.textContent = ""; }); dialog.querySelectorAll("[aria-invalid]").forEach((n) => n.removeAttribute("aria-invalid")); }
    function mark(inputId, message) { const i = $("#" + inputId), box = i.closest("details"); if (box) box.open = true; i.setAttribute("aria-invalid", "true"); const e = $("#" + inputId + "-err"); e.textContent = e.textContent ? e.textContent + " " + message : message; return i; }

    function open(id) {
      c = contracts.get(id); if (!c) return; turn++; busy = false; clearErrors();
      $("#t-title").textContent = c.title; $("#t-route").textContent = c.method + " " + c.path;
      $("#t-key-label").textContent = c.stage === "beta" ? "Beta key from the sandbox (lydb_…)" : "Quick Start sandbox key (lyd_…)";
      $("#t-scope").textContent = c.scope;
      const fill = (box, kind, fields) => { box.replaceChildren(...fields.map((f) => fieldRow(kind, f))); };
      $("#t-path-box").hidden = !c.pathParams.length; fill($("#t-path"), "path", c.pathParams);
      const used = c.query.filter((f) => f.required || c.example.query?.[f.name] !== undefined), rest = c.query.filter((f) => !used.includes(f));
      $("#t-query-box").hidden = !c.query.length; fill($("#t-query"), "query", used); fill($("#t-more"), "query", rest);
      $("#t-more-box").hidden = !rest.length; $("#t-more-box").open = false; $("#t-more-box summary").textContent = `Show ${rest.length} more optional ${rest.length === 1 ? "parameter" : "parameters"}`;
      for (const i of inputs()) { const v = i.dataset.kind === "path" ? c.example.path?.[i.dataset.name] : c.example.query?.[i.dataset.name]; i.value = v === undefined ? "" : String(v); }
      $("#t-body-box").hidden = !c.body;
      if (c.body) {
        $("#t-body").value = JSON.stringify(c.example.body, null, 2);
        $("#t-add").replaceChildren(el("option", { value: "" }, "Choose a field"), ...c.body.filter((f) => !(f.name in c.example.body)).map((f) => el("option", { value: f.name }, f.name)));
      }
      $("#t-confirm").checked = false; $("#t-warn").textContent = "";
      $("#t-result").className = "result"; $("#t-result").replaceChildren(el("h3", {}, "Answer"), el("p", { class: "muted" }, "Nothing has been simulated or sent yet."));
      refresh(); dialog.showModal(); $("#t-title").focus();
    }
    const sample = (f) => (f.enum ? f.enum[0] : f.type === "uuid" ? "11111111-1111-4111-8111-111111111111" : f.type === "boolean" ? true : f.type === "integer" || f.type === "number" ? Math.max(f.min ?? 1, 1) : f.type === "date-time" ? "2030-01-16T09:00:00Z" : f.type === "date" ? "2030-01-16" : f.type === "array" ? [Object.fromEntries(f.items.filter((x) => x.required).map((x) => [x.name, sample(x)]))] : f.type.endsWith("[]") ? [] : f.type === "object" ? (f.items ? Object.fromEntries(f.items.filter((x) => x.required).map((x) => [x.name, sample(x)])) : {}) : "Example");
    $("#t-add").addEventListener("change", (e) => {
      const name = e.target.value; e.target.value = ""; if (!name) return;
      let body; try { body = JSON.parse($("#t-body").value); } catch { clearErrors(); mark("t-body", "Fix the JSON before you add a field.").focus(); return; }
      body[name] = sample(c.body.find((f) => f.name === name)); $("#t-body").value = JSON.stringify(body, null, 2); refresh();
    });
    dialog.addEventListener("input", refresh);
    doc.addEventListener("lydia-language", refresh);
    $("#t-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => { turn++; $("#t-key").value = ""; doc.querySelector(`#${c.id} [data-try]`)?.focus(); });

    function present(r) {
      const box = $("#t-result"), rows = [];
      const heading = r.simulated ? "Simulated answer. Nothing was sent." : r.failed ? "No answer" : "Answer from the sandbox";
      box.className = "result " + (r.simulated ? "sim" : r.ok ? "ok" : "bad");
      if (r.status) rows.push(["Status", r.status + " " + (NAMES[r.status] || "")]);
      if (r.simulated) rows.push(["Time and request ID", "None, because no request was made"]); else { rows.push(["Time", r.ms + " ms"]); if (!r.failed) rows.push(["Request ID", r.requestId || "The sandbox did not share one"]); }
      const pre = el("pre", { tabindex: "0", "aria-label": "Answer body" }, el("code", {}, r.text));
      const said = el("span", { class: "said", role: "status" }), copyButton = el("button", { type: "button", "data-copy": "" }, "Copy");
      box.replaceChildren(el("h3", { tabindex: "-1" }, heading), el("dl", {}, ...rows.flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v)])), ...(r.simulated ? [el("p", { class: "muted" }, "This is the example answer from the reference. Your own values did not change it.")] : []), el("div", { class: "codebox" }, el("div", { class: "codebar" }, el("span", { class: "name" }, "Body"), said, copyButton), pre));
      box.querySelector("h3").focus();
    }
    $("#t-form").addEventListener("submit", async (e) => {
      e.preventDefault(); if (busy) return; clearErrors(); let first = null;
      const input = current(), check = validate(c, input), live = mode() === "sandbox", note = (n) => { first = first || n; };
      for (const x of check.errors) note(mark(x.at === "body" ? "t-body" : "t-" + x.at.replace(".", "-"), x.message));
      $("#t-warn").textContent = check.warnings.join(" ");
      let origin, key;
      if (live) {
        const s = sandboxAddress($("#t-address").value); key = $("#t-key").value.trim();
        if (s.error) note(mark("t-address", s.error)); origin = s.origin;
        const k = checkKey(c, key); if (k) note(mark("t-key", k));
        if (c.method !== "GET" && !$("#t-confirm").checked) note(mark("t-confirm", "Tick this to go on."));
      }
      if (first) { $("#t-status").textContent = "Check the fields marked in red. Nothing was sent."; first.focus(); return; }
      if (!live) { $("#t-status").textContent = "Simulated. Nothing was sent."; present(simulate(c, win.LydiaAnswers || {})); return; }
      const mine = ++turn; busy = true; $("#t-send").disabled = true; $("#t-status").textContent = "Sending…"; $("#t-result").setAttribute("aria-busy", "true");
      const r = await send(c, input, { origin, key });
      busy = false; $("#t-send").disabled = false; $("#t-result").removeAttribute("aria-busy");
      if (mine !== turn) return; // the dialog was closed or shows another call
      $("#t-status").textContent = r.failed ? "No answer." : "The sandbox answered " + r.status + "."; present(r);
    });
    doc.querySelectorAll("[data-try]").forEach((b) => { b.hidden = false; b.addEventListener("click", () => open(b.dataset.try)); });
    win.addEventListener("pagehide", () => { $("#t-key").value = ""; });
  }
  return { sandboxAddress, checkKey, checkValue, validate, urlOf, send, simulate, mount };
});
