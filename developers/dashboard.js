// The signed-in part of the Developers site: keys, webhooks, Beta, activity and
// the account. Each part has its own address (#keys, #beta and so on), so Back,
// links and bookmarks work as anywhere else.
"use strict";
(() => {
  const A = window.LydiaAccount, F = window.LydiaForms; if (!A) return;
  const { el } = A;
  // What a view asked for in the last 20 seconds serves the next view too, so
  // moving between the parts is quick. Any change, Refresh or a second look at
  // the same part asks the server again.
  const known = new Map(), KEEP = 20000;
  const call = (method, ...rest) => { if (method === "GET") return A.call(method, ...rest); known.clear(); return A.call(method, ...rest).finally(() => known.clear()); };
  function read(path) {
    const k = known.get(path); if (k && Date.now() - k.at < KEEP) return k.answer;
    const answer = A.call("GET", path); known.set(path, { at: Date.now(), answer }); answer.catch(() => known.delete(path)); return answer;
  }
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const view = $("#view"), toast = $("#toast");
  const titles = new Map((window.LydiaContracts || []).map((c) => [c.id, c]));

  // ---------------------------------------------------------------- pieces
  const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const day = (t) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const when = (t) => (t ? `${day(t)}, ${new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}` : "Never");
  function ago(t) {
    if (!t) return "Never";
    const m = Math.round((Date.now() - new Date(t)) / 60000);
    return m < 1 ? "Just now" : m < 60 ? `${plural(m, "minute")} ago` : m < 1440 ? `${plural(Math.round(m / 60), "hour")} ago` : m < 43200 ? `${plural(Math.round(m / 1440), "day")} ago` : day(t);
  }
  let hide = 0;
  function say(text, bad = false) { clearTimeout(hide); toast.textContent = text; toast.classList.toggle("bad", bad); toast.hidden = !text; if (text) hide = setTimeout(() => { toast.hidden = true; }, bad ? 12000 : 6000); }
  const pill = (text, kind = "") => el("span", { class: "pill " + kind }, text);
  const head = (title, lead, ...actions) => el("div", { class: "view-head" }, el("div", {}, el("h1", { tabindex: "-1" }, title), lead && el("p", { class: "lead" }, lead)), actions.length ? el("div", { class: "actions" }, actions) : null);
  const go = (label, hash, kind = "btn") => el("a", { class: kind, href: "#" + hash }, label);
  const empty = (title, text, ...actions) => el("div", { class: "empty" }, el("h2", {}, title), el("p", {}, text), el("div", { class: "actions" }, actions));
  const doing = (label, fn, kind = "btn") => { const b = el("button", { type: "button", class: kind, onclick: async () => { b.disabled = true; try { await fn(); } catch (err) { failed(err); } finally { b.disabled = false; } } }, label); return b; };
  function failed(err) { if (err instanceof A.Ended) { leave(); return; } say(err.message, true); }
  function table(caption, heads, rows) {
    return el("table", {}, el("caption", { class: "sr" }, caption), el("thead", {}, el("tr", {}, heads.map((h) => el("th", { scope: "col" }, h || el("span", { class: "sr" }, "Actions"))))),
      el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c, i) => el("td", { "data-label": heads[i] || null, class: heads[i] ? null : "row-actions" }, c))))));
  }
  // ------------------------------------------------------- three-dot menus
  // What is needed now and then waits behind three dots. One is open at a time.
  let openMenu = null;
  function dots(button, list) {
    const items = () => $$("a,button", list), show = (open, back) => { if (open) openMenu?.(false); list.hidden = !open; button.setAttribute("aria-expanded", String(open)); openMenu = open ? show : openMenu === show ? null : openMenu; if (open) { items()[0].focus({ preventScroll: true }); list.scrollIntoView?.({ block: "nearest" }); } else if (back) button.focus(); };
    button.addEventListener("click", (e) => { e.stopPropagation(); show(list.hidden); });
    list.addEventListener("click", (e) => { if (e.target.closest("a,button")) show(false, true); });
    list.addEventListener("keydown", (e) => {
      const all = items(), i = all.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1 + all.length, Home: 0, End: all.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); all[to % all.length].focus(); } else if (e.key === "Escape") { e.stopPropagation(); show(false, true); } else if (e.key === "Tab") show(false);
    });
  }
  document.addEventListener("click", (e) => { if (openMenu && !e.target.closest(".dot-list")) openMenu(false); });
  function more(label, ...items) {
    const list = el("div", { class: "dot-list", role: "menu", "aria-label": label, hidden: true }, items), button = el("button", { type: "button", class: "dots", "aria-haspopup": "menu", "aria-expanded": "false", "aria-label": label });
    items.flat().filter(Boolean).forEach((i) => i.setAttribute("role", "menuitem")); dots(button, list); return el("div", { class: "dot-box" }, button, list);
  }

  // ------------------------------------------------- while something loads
  // Grey shapes where the content will be. They stay for as long as the network
  // needs, with a line that says so, and never turn into a server error.
  const bone = (kind) => el("span", { class: "bone " + kind }), many = (n, make) => Array.from({ length: n }, make);
  const SHAPES = {
    keys: () => many(2, () => el("div", { class: "panel" }, el("div", { class: "bone-row" }, bone("dot"), el("div", {}, bone("w40"), bone("w25"))), bone("w70"), bone("w50"))),
    form: () => [el("div", { class: "panel" }, bone("w25"), bone("box"), bone("w40"), bone("box"), bone("btn-bone")), el("div", { class: "panel" }, bone("w40"), bone("w70"))],
    rows: (n = 6) => el("div", { class: "panel" }, many(n, () => el("div", { class: "bone-row" }, el("div", {}, bone("w50"), bone("w25"))))),
    stats: () => [el("div", { class: "cards stats" }, many(4, () => el("div", { class: "card stat" }, bone("w50"), bone("num"), bone("w70")))), el("div", { class: "cards three" }, many(3, () => el("div", { class: "card" }, bone("w40"), bone("w70"))))],
  };
  const SHAPE = { overview: "stats", keys: "keys", beta: "keys", "new-key": "form", incoming: "form", outgoing: "form", security: "form", activity: "rows", account: "rows" };
  const bones = (shape, title = true) => el("div", { class: "bones" }, el("div", { "aria-hidden": "true" }, title ? [bone("title"), bone("w70")] : null, SHAPES[shape]()));
  const passing = (err) => err.code === "offline" || err.status >= 500;
  // Asks until there is an answer. `tell` gets a line for the person, and the
  // way to try at once. A refusal, such as a wrong value, is still an error.
  async function steady(work, tell, alive = () => true) {
    const slow = setTimeout(() => { if (alive()) tell("Still loading. Your connection looks slow."); }, 6000);
    try {
      for (let tries = 0; ; tries++) {
        try { return await work(); } catch (err) {
          if (!passing(err) || !alive()) throw err;
          clearTimeout(slow);
          await new Promise((next) => {
            const timer = setTimeout(done, [1500, 3000, 6000, 12000][tries] || 20000); function done() { clearTimeout(timer); removeEventListener("online", done); next(); }
            addEventListener("online", done);
            tell(navigator.onLine === false ? "You're offline. This fills in by itself once you're connected." : "Waiting for a connection. This fills in by itself.", done);
          });
          if (!alive()) throw err;
        }
      }
    } finally { clearTimeout(slow); }
  }
  // The line under the grey shapes.
  const waiting = (into) => (text, now) => { let line = $(".wait-line", into); if (!line) into.append(line = el("div", { class: "wait-line", role: "status" })); line.replaceChildren(el("span", {}, text), ...(now ? [el("button", { type: "button", class: "btn quiet small", onclick: now }, "Try now")] : [])); };

  // Asks before something stops working. Escape and Cancel mean no.
  function sure({ title, text, yes, danger = true }) {
    return new Promise((answer) => {
      const box = el("dialog", { class: "ask", "aria-labelledby": "ask-title" }, el("form", { method: "dialog" }, el("h2", { id: "ask-title" }, title), el("p", {}, text),
        el("div", { class: "actions" }, el("button", { value: "yes", class: danger ? "btn stop" : "btn" }, yes), el("button", { value: "", class: "btn quiet", autofocus: true }, "Cancel"))));
      box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) box.returnValue = b.value; });
      box.addEventListener("close", () => { box.remove(); answer(box.returnValue === "yes"); });
      document.body.append(box); box.showModal();
    });
  }
  // A key or address that opens something, shown with a button to copy it.
  const copyable = (text, label) => { const b = el("button", { type: "button", class: "btn small", onclick: () => F.copy(text, b) }, label); return el("div", { class: "copy-line" }, el("code", {}, text), b); };

  // An address that works like a password: covered until someone asks for it,
  // and covered again half a minute later.
  function covered(address, label) {
    const cut = address.lastIndexOf("/") + 1, hidden = address.slice(0, cut) + "•".repeat(16), code = el("code", {}, hidden), copy = el("button", { type: "button", class: "btn small", onclick: () => F.copy(address, copy) }, label);
    let timer = 0; const cover = (on) => { clearTimeout(timer); code.textContent = on ? hidden : address; eye.textContent = on ? "Show" : "Hide"; eye.setAttribute("aria-pressed", String(!on)); if (!on) timer = setTimeout(() => cover(true), 30000); };
    const eye = el("button", { type: "button", class: "btn quiet small", "aria-pressed": "false", onclick: () => cover(eye.textContent === "Hide") }, "Show");
    return el("div", { class: "copy-line covered" }, code, el("div", { class: "actions" }, copy, eye));
  }

  // ------------------------------------------------------------- what we know
  const manager = () => ["owner", "admin"].includes(A.state.user.role);
  let beta = null; // null until asked, false where the server has no Beta
  async function loadBeta() {
    const both = [read("/developer/beta"), read("/branches")]; both[1].catch(() => {}); // without Beta, nobody needs the branches
    try { beta = { ...await both[0] }; } catch (err) { if (err.status !== 404) throw err; beta = false; }
    if (beta) beta.branches = (await both[1]).filter((b) => !b.archived);
    return beta;
  }
  const nameOf = (id) => titles.get(id)?.title || id;
  const refuses = (id) => Boolean(titles.get(id)?.refusal);
  async function loadKeys() {
    const [plain] = await Promise.all([read("/api-keys"), loadBeta()]);
    const keys = plain.map((k) => ({ ...k, beta: false, on: !k.revoked_at && (!k.expires_at || new Date(k.expires_at) > new Date()) }));
    for (const k of beta?.keys || []) keys.push({ ...k, beta: true, on: k.active });
    return keys.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  const SCOPES = { "contacts:read": "Read contacts", "contacts:write": "Create contacts", "ai-work:read": "Read open AI Work" };
  const reach = (k) => (k.beta ? plural(k.operations.length, "Beta call") : (k.scopes || []).map((s) => SCOPES[s] || s).join(", "));
  // What a Beta key may do, one line for each part of LydiaCRM.
  const parts = (k) => [...(beta?.operations || []).reduce((m, op) => { if (k.operations.includes(op.id)) m.set(op.family, [...(m.get(op.family) || []), op]); return m; }, new Map())].map(([family, ops]) => [family, ops.every(reads) ? "Read" : ops.some(reads) ? "Read and change" : "Change"]);
  // A picture that the page already has, beside the dashboard's own links.
  const picture = (view, kind = "") => { const p = el("span", { class: "pic " + kind }), i = $(`.side [data-view=${view}] svg`); if (i) p.append(i.cloneNode(true)); return p; };
  function keyCard(k, act = true) {
    const areas = k.beta ? parts(k) : [], fact = (name, value, kind) => el("div", { class: kind || null }, el("dt", {}, name), el("dd", {}, value));
    return el("li", { class: "key" + (k.on ? "" : " ended") }, el("div", { class: "key-top" }, picture(k.beta ? "beta" : "keys", k.beta ? "beta" : ""), el("div", {}, el("b", {}, k.name), el("p", {}, el("code", {}, k.key_prefix + "…"), standing(k))), act && k.on ? more(`Options for ${k.name}`, doing("Rotate", () => rotate(k), ""), doing("Revoke", () => revoke(k), "stop")) : null),
      el("dl", {}, fact(k.on ? "Can do" : "Could do", k.beta ? `${reach(k)}${areas.length ? ` in ${plural(areas.length, "area")}` : ""}` : reach(k) || "Nothing", "all"), fact("Last used", ago(k.last_used_at)), k.beta ? fact(k.on ? "Works until" : "Ended", day(k.revoked_at || k.expires_at)) : fact("Type", "Quick Start")),
      areas.length ? el("details", {}, el("summary", {}, "What it can reach"), el("ul", {}, areas.map(([family, level]) => el("li", {}, family, el("span", {}, level))))) : null);
  }
  const keyCards = (label, list, act) => el("ul", { class: "keys", "aria-label": label }, list.map((k) => keyCard(k, act)));
  function standing(k) {
    if (k.on) return pill("Active", "live dot");
    if (k.revoked_at) return pill("Revoked", "off");
    if (new Date(k.expires_at) <= new Date()) return pill("Expired", "off");
    if (beta?.enrollment.paused) return pill("Paused", "stop");
    return pill("Stopped", "stop");
  }

  // ---------------------------------------------------------------- overview
  async function overview() {
    const { user, workspace, two_step } = A.state, first = user.name.split(" ")[0] || "there";
    const top = head(`Hello, ${first}`, `${workspace.name}, where you are ${{ owner: "the owner", admin: "an admin" }[user.role] || "a team member"}.`);
    if (!manager()) return [top, notManager()];
    const keys = two_step ? await loadKeys() : [], live = keys.filter((k) => k.on), used = keys.some((k) => k.last_used_at), parts = [top, trial()];
    const steps = [
      ["Create your account", "Done. The same email and password open LydiaCRM.", true],
      ["Turn on two-step sign-in", "It protects the keys that you make. You set it up once, here.", two_step, go("Turn it on", "security")],
      ["Make your first key", "A key lets your code, n8n or Make reach this workspace.", live.length > 0 || used, go("Make a key", "new-key")],
      ["Send your first request", "Copy one command, run it, and see your contacts come back.", used, el("a", { class: "btn", href: "quickstart.html#request" }, "Show me how")],
    ];
    const next = steps.findIndex((s) => !s[2]);
    if (next > 0) parts.push(el("section", { class: "panel", "aria-labelledby": "begin" }, el("h2", { id: "begin" }, "Get started"), el("ol", { class: "todo" }, steps.map(([title, text, done, action], i) => el("li", { class: done ? "done" : i === next ? "now" : "" }, el("div", {}, el("b", {}, title, el("span", { class: "sr" }, done ? " (done)" : "")), el("p", {}, text)), i === next ? action : null)))));
    if (two_step) {
      const [hooks, connections] = await Promise.all([read("/webhooks/inbound"), read("/integrations/connections")]);
      const out = connections.find((c) => c.kind === "automation_webhook"), latest = keys.map((k) => k.last_used_at).filter(Boolean).sort().at(-1);
      const card = (hash, title, big, text) => el("li", {}, el("a", { class: "card stat", href: "#" + hash }, el("span", {}, title), el("b", {}, big), el("small", {}, text)));
      parts.push(el("h2", {}, "Your workspace at a glance"), el("ul", { class: "cards stats" },
        card("keys", "API keys", String(live.length), live.length ? (latest ? "Last used " + ago(latest).toLowerCase() : "Not used yet") : "None yet"),
        card("incoming", "Incoming", String(hooks.length), hooks.length ? plural(hooks.reduce((n, h) => n + h.received_count, 0), "event") + " received" : "None yet"),
        card("outgoing", "Outgoing", out ? "Connected" : "Off", out ? (out.signed ? "Signed with your secret" : "No signing secret") : "No endpoint yet"),
        beta && card("beta", "Beta", beta.enrollment.paused ? "Paused" : beta.enrollment.enabled ? "On" : "Off", beta.enrollment.enabled ? plural(beta.keys.filter((k) => k.active).length, "active key") : "Deals, jobs, quotes and more")));
    }
    parts.push(el("h2", {}, "Learn"), el("ul", { class: "cards three" }, [["quickstart.html", "Quick Start", "Your first answer in three steps."], ["api-reference.html", "API Reference", "Every call, with code in seven languages."], ["incoming-webhooks.html", "Webhooks", "Bring leads in and send updates out."]].map(([href, t, p]) => el("li", {}, el("a", { class: "card", href }, el("h3", {}, t), el("p", {}, p))))));
    return parts;
  }
  function trial() {
    const w = A.state.workspace; if (w.plan !== "trial" || !w.trial_ends_at) return null;
    const left = Math.ceil((new Date(w.trial_ends_at) - Date.now()) / 864e5);
    if (left > 7) return null;
    return el("div", { class: "note" + (left <= 3 ? " warn" : "") }, el("p", {}, left > 0 ? `Your free trial of LydiaCRM has ${plural(left, "day")} left. After that, this workspace can be read but not changed, by you or by a key. ` : "The free trial of this workspace has ended. Keys can still read, but nothing can be created or changed. ", el("a", { href: A.CRM + "/billing" }, "See the plans")));
  }
  const notManager = () => el("div", { class: "panel" }, el("h2", {}, "You're signed in"), el("p", {}, `Every guide and all of the API reference are open to you. Keys and webhooks of ${A.state.workspace.name} are kept by its owner and admins, so ask one of them for a key.`), el("div", { class: "actions" }, el("a", { class: "btn", href: "api-reference.html" }, "Open the API reference"), el("a", { class: "btn quiet", href: "quickstart.html" }, "Quick Start")));

  // ---------------------------------------------------------------- two-step
  function security(back) {
    if (A.state.two_step) { location.hash = "account"; return []; }
    const box = el("div", { id: "setup-box" });
    F.twoStep(box, { begin: () => call("POST", "/me/mfa/setup", {}), finish: async (code) => { const on = await call("POST", "/me/mfa/enable", { code }, { cookie: true }); hold = true; A.take(on.auth); return on; }, done: () => { hold = false; say("Two-step sign-in is on."); if (back) route(); else location.hash = "new-key"; } });
    return [head("Turn on two-step sign-in", back ? "This part opens once you have it. A key keeps working after you sign out, so whoever makes one proves it's them with a code from their phone." : "A key keeps working after you sign out, so whoever makes one proves it's them with a code from their phone. You set it up once."),
      el("div", { class: "panel narrow" }, box), el("p", { class: "muted" }, "It protects your LydiaCRM sign-in too. Your other devices are signed out once, and ask for a code from then on.")];
  }
  let hold = false; // the recovery codes stay on screen until they are saved

  // -------------------------------------------------------------------- keys
  async function keysView() {
    const all = await loadKeys(), on = all.filter((k) => k.on || (!k.revoked_at && beta?.enrollment.paused && k.beta)), off = all.filter((k) => !on.includes(k));
    const make = go("Create a key", "new-key");
    return [head("API keys", "A key lets one tool reach this workspace. Make one for each tool, so that you can stop one without stopping the rest.", make), trial(), el("div", { id: "fresh" }),
      on.length ? keyCards("Active keys", on) : empty("No active keys", "Make a key, then use it in your code, n8n or Make.", go("Create your first key", "new-key"), el("a", { class: "btn quiet", href: "quickstart.html" }, "How keys work")),
      off.length ? el("details", { class: "older" }, el("summary", {}, `Keys that no longer work (${off.length})`), keyCards("Keys that no longer work", off)) : null];
  }
  function secret(k, title) {
    const sample = `curl "${A.CRM}${k.beta ? (titles.get(k.operations.find((o) => titles.get(o)?.method === "GET" && !titles.get(o).pathParams.length)) || { path: "" }).path : "/api/v1/contacts?limit=5"}" \\\n  -H "Authorization: Bearer YOUR_KEY"`;
    const tries = k.beta ? k.operations.some((o) => titles.get(o)?.method === "GET" && !titles.get(o).pathParams.length) : k.scopes.includes("contacts:read");
    const box = el("section", { class: "panel fresh", "aria-labelledby": "fresh-title" }, el("h2", { id: "fresh-title", tabindex: "-1" }, title), el("p", {}, "This is the only time it shows. Put it in your tool's password store now, such as an n8n credential or a Make keychain."), copyable(k.secret, "Copy the key"),
      tries ? el("details", {}, el("summary", {}, "Test it with one command"), el("p", {}, "Put your key in place of YOUR_KEY. It only reads."), copyable(sample, "Copy")) : null,
      el("div", { class: "actions" }, el("button", { type: "button", class: "btn quiet", onclick: () => { box.remove(); if (location.hash !== "#keys") location.hash = "keys"; } }, "I've saved it")));
    return box;
  }
  async function rotate(k) {
    if (!await sure({ title: `Rotate “${k.name}”?`, text: "The old key stops now, and a new one shows once. To switch without a gap, make a second key first and revoke this one later.", yes: "Rotate the key" })) return;
    const next = await call("POST", (k.beta ? "/developer/beta/keys/" : "/api-keys/") + k.id + "/rotate");
    await route(); $("#fresh")?.replaceChildren(secret({ ...k, ...next, beta: k.beta }, `The new key for “${k.name}”`)); $("#fresh-title")?.focus();
  }
  async function revoke(k) {
    if (!await sure({ title: `Revoke “${k.name}”?`, text: "Anything that uses this key stops working at once. You can't undo it, but you can make a new key.", yes: "Revoke the key" })) return;
    await call("DELETE", (k.beta ? "/developer/beta/keys/" : "/api-keys/") + k.id); say(`“${k.name}” is revoked.`); await route();
  }

  // ----------------------------------------------------------------- new key
  // The parts of LydiaCRM that Beta reaches, in the order people think of them.
  const GROUPS = window.LydiaGroups || [];
  // [group, [[part, calls], …]], with anything that has no group yet at the end.
  function grouped(everything) {
    const by = new Map();
    for (const op of beta.operations) { if (!everything && refuses(op.id)) continue; const f = op.family; if (!by.has(f)) by.set(f, []); by.get(f).push(op); }
    const known = GROUPS.flatMap(([, parts]) => parts), rest = [...by.keys()].filter((f) => !known.includes(f));
    return [...GROUPS, ["More", rest]].map(([name, parts]) => [name, parts.filter((f) => by.has(f)).map((f) => [f, by.get(f)])]).filter(([, parts]) => parts.length);
  }
  const reads = (op) => op.method === "GET";
  async function newKey() {
    await loadBeta();
    const wantBeta = beta && sub === "beta", form = el("form", { method: "post", novalidate: true, class: "key-form" });
    const choice = (value, title, text, tag, checked) => el("label", { class: "pick-card" }, el("input", { type: "radio", name: "kind", value, checked }), el("span", {}, el("b", {}, title, " ", tag), el("small", {}, text)));
    const access = el("div", { id: "access" });
    form.append(
      el("div", { class: "field" }, el("label", { for: "key-name" }, "Name"), el("input", { id: "key-name", name: "name", maxlength: "80", required: true, autocomplete: "off", placeholder: "n8n, new leads", "data-need": "Give the key a name, so that you know later what uses it." }), el("small", {}, "Name it after the tool that will use it.")),
      ...(beta ? [el("fieldset", {}, el("legend", {}, "What should it work with?"), el("div", { class: "pick-cards" },
        choice("standard", "Contacts", "Read and create contacts, and read open AI Work. These calls won't change under you.", pill("Quick Start"), !wantBeta),
        choice("beta", "More of LydiaCRM", "Deals, tasks, jobs, quotes, invoices and more. These calls are new and can still change.", pill("Beta", "beta"), wantBeta)))] : []),
      access, el("p", { class: "form-error", role: "alert" }),
      el("div", { class: "actions" }, el("button", { type: "submit", class: "btn", "data-busy": "Creating…" }, "Create the key"), go("Cancel", "keys", "btn quiet")));
    const submit = $("[type=submit]", form), isBeta = () => form.elements.kind?.value === "beta";

    function draw() {
      submit.hidden = false;
      if (!isBeta()) {
        access.replaceChildren(el("fieldset", {}, el("legend", {}, "What may it do?"), Object.entries({ "contacts:read": "Look contacts up", "contacts:write": "Add new contacts", "ai-work:read": "See what is waiting in AI Work" }).map(([scope, text], i) => el("label", { class: "tick" }, el("input", { type: "checkbox", name: "scope", value: scope, checked: i === 0 }), el("span", {}, el("b", {}, SCOPES[scope]), el("small", {}, text))))));
        return;
      }
      const en = beta.enrollment;
      if (en.paused || !en.enabled) {
        submit.hidden = true;
        access.replaceChildren(en.paused ? pausedNote() : turnOn(async () => { say("Beta is on. Now choose what the key may do."); draw(); $("#access legend").focus?.(); }));
        return;
      }
      access.replaceChildren(...betaAccess());
      total();
    }
    // One row for each part of LydiaCRM, with the single calls folded inside.
    function betaAccess() {
      const row = ([family, ops]) => {
        const r = ops.filter(reads).length, c = ops.length - r;
        const level = el("select", { "aria-label": family, "data-family": family, onchange: (e) => { if (e.target.value !== "some") ticks(family).forEach((t) => { const op = ops.find((o) => o.id === t.value); t.checked = e.target.value === "all" || (e.target.value === "read" && reads(op)); }); total(); } },
          el("option", { value: "none" }, "No access"), r ? el("option", { value: "read" }, "Read") : null, c ? el("option", { value: "all" }, r ? "Read and change" : "Change") : null, el("option", { value: "some", hidden: true }, "Chosen calls"));
        return el("li", {}, el("div", {}, el("b", {}, family), level), el("details", {}, el("summary", {}, plural(ops.length, "call"), el("span", { class: "chosen", "data-chosen": family })), ops.map((op) => el("label", { class: "tick" }, el("input", { type: "checkbox", name: "op", value: op.id, "data-of": family, onchange: () => { sync(family, ops); total(); } }), el("span", {}, el("b", {}, nameOf(op.id)), el("small", {}, op.method + " " + op.path.replace("/api/v1", "")))))));
      };
      const preset = (label, value) => el("button", { type: "button", class: "btn quiet small", onclick: () => { $$("select[data-family]", form).forEach((s) => { s.value = value === "all" && ![...s.options].some((o) => o.value === "all") ? "read" : value === "read" && ![...s.options].some((o) => o.value === "read") ? "none" : value; s.dispatchEvent(new Event("change")); }); } }, label);
      const allowed = beta.branches.filter((b) => (beta.enrollment.branch_ids || []).includes(b.id));
      return [
        el("fieldset", {}, el("legend", { tabindex: "-1" }, "What may it do?"), el("p", { class: "hint" }, "Give it only what the tool needs. Everything here is your real data."), el("div", { class: "actions presets" }, preset("Read all", "read"), preset("Change all", "all"), preset("Clear", "none")), grouped().map(([group, parts]) => el("div", { class: "area-group" }, el("h3", {}, group), el("ul", { class: "areas" }, parts.map(row)))), el("p", { class: "hint" }, "Finishing a visit and editing its notes aren't listed. Those prove that work was done, so only a signed-in team member can do them.")),
        allowed.length > 1 ? el("fieldset", {}, el("legend", {}, "Which branches?"), allowed.map((b) => el("label", { class: "tick" }, el("input", { type: "checkbox", name: "branch", value: b.id, checked: true }), el("span", {}, b.name)))) : allowed.map((b) => el("input", { type: "hidden", name: "branch", value: b.id })),
        el("div", { class: "field" }, el("label", { for: "key-hours" }, "Stops working after"), el("select", { id: "key-hours", name: "hours" }, [["24", "1 day"], ["168", "7 days"], ["720", "30 days"], ["2160", "90 days"]].map(([v, t]) => el("option", { value: v, selected: v === "720" }, t))), el("small", {}, "Beta keys always end, 90 days at most. You can rotate one before then.")),
      ].flat();
    }
    const ticks = (family) => $$("input[name=op]", form).filter((t) => t.dataset.of === family);
    function sync(family, ops) {
      const on = ticks(family).filter((t) => t.checked).map((t) => t.value), r = ops.filter(reads);
      $$("select[data-family]", form).find((s) => s.dataset.family === family).value = !on.length ? "none" : on.length === ops.length ? (r.length === ops.length ? "read" : "all") : on.length === r.length && r.every((o) => on.includes(o.id)) ? "read" : "some";
    }
    function total() {
      const n = $$("input[name=op]:checked", form).length;
      $$("[data-chosen]", form).forEach((s) => { const k = ticks(s.dataset.chosen).filter((t) => t.checked).length; s.textContent = k ? `${k} chosen` : ""; });
      submit.textContent = n ? `Create a key for ${plural(n, "call")}` : "Create the key";
    }

    $$("[name=kind]", form).forEach((r) => r.addEventListener("change", draw)); draw();
    F.work(form, async (_, f) => {
      const d = new FormData(f), name = d.get("name").trim();
      if (!name) throw new Error("Give the key a name, so that you know later what uses it.");
      if (!d.getAll(isBeta() ? "op" : "scope").length) throw new Error("Choose at least one thing that the key may do.");
      if (isBeta() && beta.branches.length && !d.getAll("branch").length) throw new Error("Choose at least one branch.");
      const k = isBeta() ? await call("POST", "/developer/beta/keys", { name, operations: d.getAll("op"), branch_ids: d.getAll("branch"), expires_in_hours: Number(d.get("hours")) }) : await call("POST", "/api-keys", { name, scopes: d.getAll("scope") });
      view.replaceChildren(head("Your key is ready", null), secret({ ...k, beta: isBeta() }, `Copy “${k.name}” now`)); scrollTo(0, 0); $("#fresh-title").focus();
    });
    return [el("p", { class: "back" }, go("API keys", "keys", "")), head("Create a key", null), trial(), form];
  }

  // -------------------------------------------------------------------- beta
  const pausedNote = () => el("div", { class: "note warn" }, el("p", {}, el("b", {}, "LydiaCRM has paused Beta for everyone right now."), " Your setting and your keys are kept, and they work again when it resumes. No new Beta key can be made until then."));
  // The one place where Beta is turned on, here and while a key is being made.
  function turnOn(after) {
    const many = beta.branches.length > 1, box = el("div", { class: "switch-box" });
    const list = el("div", { class: "branch-list", hidden: true }, beta.branches.map((b) => el("label", { class: "tick" }, el("input", { type: "checkbox", name: "enroll", value: b.id, checked: true }), el("span", {}, b.name))));
    const which = (value, text, checked) => el("label", { class: "tick" }, el("input", { type: "radio", name: "which", value, checked, onchange: () => { list.hidden = value !== "some"; } }), el("span", {}, text));
    box.append(el("h2", { class: "off-title" }, pill("Off", "off"), ` Beta is off in ${A.state.workspace.name}`), el("p", {}, "Turning it on lets you make Beta keys. It changes nothing in LydiaCRM by itself, and you can turn it off at any time."),
      el("ul", { class: "plain-list" }, el("li", {}, "A Beta key works on your real records, and only on what you choose for it."), el("li", {}, "Beta calls can still change, so check the reference before you rely on one.")),
      many ? el("fieldset", {}, el("legend", {}, "Which branches may Beta keys reach?"), which("all", "All of them", true), which("some", "Only some", false), list) : "",
      doing("Turn on Beta", async () => {
        const branch_ids = many && $("[name=which]:checked", box).value === "some" ? $$("[name=enroll]:checked", box).map((i) => i.value) : beta.branches.map((b) => b.id);
        if (many && !branch_ids.length) throw new Error("Choose at least one branch.");
        await call("PUT", "/developer/beta/enrollment", { enabled: true, branch_ids }); await loadBeta(); await after();
      }));
    return box;
  }
  // One drop-down for everything that Beta adds: a group, its parts, their calls.
  function whatItAdds() {
    const groups = grouped(true), count = (parts) => parts.reduce((n, [, ops]) => n + ops.length, 0);
    const line = (op) => el("li", {}, el("a", { href: "api-reference.html#" + op.id }, nameOf(op.id)), refuses(op.id) ? pill("Team members only", "off") : pill(reads(op) ? "Read" : "Change", reads(op) ? "live" : ""));
    return el("details", { class: "folds adds" }, el("summary", {}, el("span", {}, el("b", {}, "What Beta adds"), el("small", {}, `${beta.operations.length} calls in ${plural(groups.length, "group")}`))),
      el("div", { class: "adds-groups" }, groups.map(([group, parts]) => el("details", { name: "adds" }, el("summary", {}, el("span", {}, el("b", {}, group), el("small", {}, parts.length > 1 ? parts.map(([f]) => f).join(" · ") : parts[0][0])), el("span", { class: "count" }, count(parts), el("span", { class: "sr" }, " calls"))),
        parts.map(([f, ops]) => el("section", {}, el("h3", {}, f), el("ul", {}, ops.map(line))))))));
  }
  async function betaView() {
    await loadBeta();
    if (!beta) return [head("Beta", "This server doesn't offer Beta calls.")];
    const en = beta.enrollment, on = beta.keys.filter((k) => k.active);
    const inside = whatItAdds();
    const top = head("Beta", `${beta.operations.length} more calls for deals, tasks, jobs, quotes, invoices and automations.`);
    if (!en.enabled) return [top, en.paused ? pausedNote() : null, trial(), el("section", { class: "panel state off" }, turnOn(async () => { location.hash = "new-key-beta"; say("Beta is on. Make your first Beta key."); })), inside];
    const names = beta.branches.filter((b) => (en.branch_ids || []).includes(b.id)).map((b) => b.name), stale = beta.branches.length && !names.length;
    const events = await call("GET", "/developer/beta/events").catch(() => []), calls = events.filter((e) => e.operation_id).slice(0, 25);
    const off = doing("Turn off Beta", async () => {
        if (!await sure({ title: "Turn Beta off?", text: on.length ? `${on.length === 1 ? "Your Beta key stops" : `All ${on.length} Beta keys stop`} on the next call, for good. If you turn Beta on again later, you make new ones. Quick Start keys and webhooks carry on.` : "You have no active Beta key, so nothing stops working. Quick Start keys and webhooks carry on.", yes: "Turn off Beta" })) return;
        await call("PUT", "/developer/beta/enrollment", { enabled: false, branch_ids: [] }); say("Beta is off."); await route();
      }, "stop"), pick = () => changeBranches(names);
    return [top, en.paused ? pausedNote() : null,
      el("section", { class: "panel state on" }, el("div", { class: "state-line keep" }, el("div", {}, el("h2", {}, pill(en.paused ? "Paused" : "On", en.paused ? "stop dot" : "live dot"), ` Beta is on in ${A.state.workspace.name}`), el("p", {}, "Since " + when(en.changed_at) + ".")), more("Options for Beta", beta.branches.length > 1 && !stale ? doing("Change branches", pick, "") : null, off)),
        beta.branches.length ? el("p", {}, stale ? el("b", {}, "You've added branches since Beta was turned on, so choose which ones Beta keys may reach. ") : `Beta keys may reach ${names.length === beta.branches.length && names.length > 1 ? "every branch" : names.join(", ")}.`) : null,
        en.paused ? null : el("div", { class: "actions" }, stale ? doing("Choose branches", pick) : go("Make a Beta key", "new-key-beta"))),
      el("h2", {}, "Beta keys"), on.length ? keyCards("Active Beta keys", on.map((k) => ({ ...k, beta: true, on: true }))) : el("p", { class: "none-yet" }, "None yet. A Beta key does only what you choose for it."),
      calls.length ? el("details", { class: "older" }, el("summary", {}, "Recent Beta calls"), table("Recent Beta calls", ["When", "Call", "Result", "Request ID"], calls.map((e) => [when(e.occurred_at), nameOf(e.operation_id), e.outcome === "permitted" ? pill("Allowed", "live") : [pill("Refused", "stop"), " " + e.reason.replace(/_/g, " ")], el("code", {}, e.request_id || "")]))) : null,
      inside];
  }
  async function changeBranches(now) {
    const box = el("dialog", { class: "ask", "aria-labelledby": "br-title" }), out = el("p", { class: "form-error", role: "alert" }), active = beta.keys.filter((k) => k.active).length;
    const picks = beta.branches.map((b) => el("label", { class: "tick" }, el("input", { type: "checkbox", name: "b", value: b.id, checked: now.includes(b.name) }), el("span", {}, b.name)));
    const save = el("button", { type: "button", class: active ? "btn stop" : "btn", onclick: async () => {
      const branch_ids = $$("[name=b]:checked", box).map((i) => i.value), was = beta.enrollment.branch_ids || [];
      if (!branch_ids.length) { out.textContent = "Choose at least one branch."; return; }
      if (branch_ids.length === was.length && branch_ids.every((b) => was.includes(b))) { box.close(); say("Nothing changed."); return; }
      save.disabled = true;
      try { await call("PUT", "/developer/beta/enrollment", { enabled: true, branch_ids }); box.close(); say(active ? "Branches changed. Make new Beta keys." : "Branches changed."); await route(); } catch (err) { save.disabled = false; out.textContent = err.message; }
    } }, active ? "Change and stop the keys" : "Save");
    box.append(el("h2", { id: "br-title" }, "Which branches may Beta keys reach?"), ...picks, active ? el("div", { class: "note warn" }, el("p", {}, `Changing this stops ${active === 1 ? "your Beta key" : `all ${active} Beta keys`} at once, and you make new ones.`)) : "", out, el("div", { class: "actions" }, save, el("button", { type: "button", class: "btn quiet", onclick: () => box.close() }, "Cancel")));
    box.addEventListener("close", () => box.remove()); document.body.append(box); box.showModal();
  }

  // ---------------------------------------------------------------- incoming
  async function incoming() {
    const hooks = await read("/webhooks/inbound");
    const form = el("form", { method: "post", novalidate: true, class: "one-line" }, el("div", { class: "field" }, el("label", { for: "hook-name" }, "Name of the tool or form"), el("input", { id: "hook-name", name: "name", maxlength: "80", required: true, autocomplete: "off", placeholder: "Website contact form", "data-need": "Name it after the tool that will post to it." })), el("button", { type: "submit", class: "btn", "data-busy": "Creating…" }, "Create an address"), el("p", { class: "form-error", role: "alert" }));
    F.work(form, async ({ name }) => { await call("POST", "/webhooks/inbound", { name: name.trim() }); say(`“${name.trim()}” is ready. Copy its address into your tool.`); await route(); });
    const one = (h) => {
      const log = el("div", { class: "log" }), url = new URL(h.url, A.CRM).href;
      return el("li", { class: "panel hook" }, el("div", { class: "state-line keep" }, el("div", {}, el("h2", {}, h.name), el("p", {}, h.received_count ? `${plural(h.received_count, "event")} received, the last one ${ago(h.last_received_at).toLowerCase()}.` : "Nothing received yet.")), more(`Options for ${h.name}`,
        doing("History", async () => { if (log.childNodes.length) { log.replaceChildren(); return; } const wait = bones("rows", false); log.replaceChildren(wait); let d; try { d = await steady(() => call("GET", `/webhooks/inbound/${h.id}/deliveries`), waiting(wait), () => wait.isConnected); } catch (err) { log.replaceChildren(); throw err; } if (!wait.isConnected) return; log.replaceChildren(d.length ? table(`Newest events for ${h.name}`, ["Received", "Size", "Retry key", "Matched a contact"], d.map((x) => [when(x.received_at), plural(x.payload_bytes, "byte"), x.has_idempotency_key ? "Yes" : "No", x.contact_id ? "Yes" : "No"])) : el("p", {}, "Nothing received yet.")); }, ""),
        doing("Delete", async () => { if (!await sure({ title: `Delete “${h.name}”?`, text: "Anything that posts to this address stops working at once.", yes: "Delete the address" })) return; await call("DELETE", "/webhooks/inbound/" + h.id); say(`“${h.name}” is deleted.`); await route(); }, "stop"))), covered(url, "Copy the address"), log);
    };
    return [head("Incoming webhooks", "Give a form or a tool one private address. What it posts becomes a contact and can start an automation."), trial(), el("section", { class: "panel" }, form, el("p", { class: "muted" }, "Treat the address like a password. ", el("a", { href: "incoming-webhooks.html" }, "How incoming webhooks work"))), hooks.length ? el("ul", { class: "hooks" }, hooks.map(one)) : null];
  }

  // ---------------------------------------------------------------- outgoing
  const TOOLS = { n8n_webhook: "n8n", make_webhook: "Make", custom_webhook: "Another tool or your own server" };
  async function outgoing() {
    const [connections, sent] = await Promise.all([read("/integrations/connections"), call("GET", "/webhooks/outbound/deliveries")]), hook = connections.find((c) => c.kind === "automation_webhook");
    const signing = el("input", { id: "out-secret", name: "signing_secret", type: "password", autocomplete: "off" });
    const make = el("button", { type: "button", class: "btn quiet small", onclick: () => { signing.type = "text"; signing.value = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join(""); F.copy(signing.value, make); } }, "Make one and copy it");
    const form = el("form", { method: "post", novalidate: true },
      el("div", { class: "field" }, el("label", { for: "out-tool" }, "Tool"), el("select", { id: "out-tool", name: "provider" }, Object.entries(TOOLS).map(([v, t]) => el("option", { value: v, selected: hook?.provider === v }, t)))),
      el("div", { class: "field" }, el("label", { for: "out-url" }, "Address that receives the calls"), el("input", { id: "out-url", name: "url", type: "url", required: true, pattern: "https://.+", autocomplete: "off", placeholder: "https://", "data-need": "Enter the whole address, starting with https://" })),
      el("div", { class: "field" }, el("label", { for: "out-secret" }, "Signing secret"), signing, el("small", {}, "Recommended. Your server uses the same secret to check that a call is really from LydiaCRM. It isn't shown again. "), el("div", {}, make)),
      el("p", { class: "form-error", role: "alert" }), el("button", { type: "submit", class: "btn", "data-busy": "Connecting…" }, hook ? "Replace the connection" : "Connect"));
    F.work(form, async (d) => {
      if (hook?.signed && !d.signing_secret && !await sure({ title: "Connect without a signing secret?", text: "Calls stop carrying a signature that your server can check, so it may refuse them.", yes: "Connect without one" })) return;
      await call("POST", "/integrations/connections", { kind: "automation_webhook", provider: d.provider, from: "LydiaCRM Developers", config: { url: d.url, signing_secret: d.signing_secret || "" } }); say("Connected."); await route();
    });
    const body = hook ? [el("div", { class: "state-line keep" }, el("div", {}, el("h2", {}, pill("Connected", "live dot"), " " + (TOOLS[hook.provider] || "Your endpoint")), el("p", {}, hook.signed ? "Calls are signed with your secret." : "No signing secret is set, so you can't check who sent a call. Connect again with one to change that.")), more("Options for the endpoint", doing("Disconnect", async () => { if (!await sure({ title: "Disconnect the endpoint?", text: "“Connected-app request” steps stop delivering. “Send a webhook” calls are no longer signed with your secret, so a server that checks them may refuse them.", yes: "Disconnect" })) return; await call("DELETE", "/integrations/connections/automation_webhook"); say("Disconnected."); await route(); }, "stop"))), el("details", {}, el("summary", {}, "Change the address or the secret"), form)] : [el("h2", {}, "Connect your endpoint"), form];
    return [head("Outgoing webhooks", "An automation can tell n8n, Make or your own server when something happens."), trial(), el("section", { class: "panel" }, body, el("p", { class: "muted" }, "Then add the step to an automation in LydiaCRM. ", el("a", { href: "outgoing-webhooks.html" }, "How outgoing webhooks work"))),
      el("div", { class: "state-line apart" }, el("h2", {}, "Delivery history"), doing("Refresh", async () => { await route(); say("The history is up to date."); }, "btn quiet small")),
      sent.length ? table("Newest deliveries", ["When", "Result", "Automation", "Detail"], sent.map((d) => [when(d.occurred_at), pill(d.status === "succeeded" ? "Delivered" : d.status[0].toUpperCase() + d.status.slice(1), d.status === "succeeded" ? "live" : "stop"), d.automation_name || "", d.detail || ""])) : el("p", { class: "none-yet" }, "No deliveries yet.")];
  }

  // ---------------------------------------------------------------- activity
  const CHANGES = { key_created: "Created a key", key_rotated: "Rotated a key", key_revoked: "Revoked a key", incoming_created: "Created an incoming webhook", incoming_deleted: "Deleted an incoming webhook", endpoint_connected: "Connected the outgoing endpoint", endpoint_disconnected: "Disconnected the outgoing endpoint", beta_on: "Turned Beta on", beta_off: "Turned Beta off", beta_key_created: "Created a Beta key", beta_key_rotated: "Rotated a Beta key", beta_key_revoked: "Revoked a Beta key" };
  async function activity() {
    const list = await call("GET", "/developer/activity");
    return [head("Activity", "Who changed a key, a webhook or Beta, and when. Keys and secrets never show here."), list.length ? el("ul", { class: "events", "aria-label": "Changes" }, list.map((d) => el("li", {}, el("div", {}, el("b", {}, CHANGES[d.action] || d.action), el("span", {}, d.subject)), el("small", {}, el("span", {}, d.actor || "Unknown"), el("time", { datetime: d.occurred_at }, when(d.occurred_at)))))) : empty("Nothing yet", "Changes that you and your team make show here.")];
  }

  // ----------------------------------------------------------------- account
  function account() {
    const { user, workspace, two_step } = A.state, row = (k, v, action) => el("div", {}, el("dt", {}, k), el("dd", {}, v), action ? el("dd", {}, action) : null);
    return [head("Account", "One account for LydiaCRM and for this site."),
      el("dl", { class: "panel account" }, row("Name", user.name), row("Email", user.email), row("Workspace", [workspace.name, " ", el("span", { class: "muted" }, { owner: "Owner", admin: "Admin" }[user.role] || "Team member")]),
        row("Two-step sign-in", two_step ? [pill("On", "live"), " You use a code from your phone."] : [pill("Off", "stop"), " Needed to make keys."], two_step ? null : go("Turn it on", "security", "btn small")),
        row("Password", "Change it in LydiaCRM, under Settings, Account. That signs you out here everywhere.", el("a", { class: "btn quiet small", href: A.CRM + "/settings?section=account" }, "Open settings"))),
      el("section", { class: "panel" }, el("h2", {}, "Signed in on this browser"), el("p", {}, "You stay signed in until you sign out, or until 90 days pass without a visit. Your keys keep working after you sign out."),
        el("div", { class: "actions" }, el("button", { type: "button", class: "btn", onclick: out }, "Sign out"), doing("Sign out on every device", async () => { if (!await sure({ title: "Sign out of this site everywhere?", text: "Every browser where you're signed in to LydiaCRM Developers asks for your password again. LydiaCRM itself and your keys are not affected.", yes: "Sign out everywhere", danger: false })) return; leaving = true; try { await A.signOut({ everywhere: true }); location.replace("signin.html"); } catch (err) { leaving = false; throw err; } }, "btn quiet")))];
  }
  let leaving = false;
  async function out() { leaving = true; try { await A.signOut(); location.replace("index.html"); } catch { view.replaceChildren(); A.left(); } }

  // -------------------------------------------------------------- navigation
  const VIEWS = { overview, keys: keysView, "new-key": newKey, incoming, outgoing, beta: betaView, activity, account, security: () => security(false) };
  const OLD = { webhooks: "incoming", t: "overview", changes: "activity", safety: "account", connect: "overview", "": "overview" };
  const OPEN = ["overview", "account", "security"]; // open without a second step
  let turn = 0, shown = "", sub = "";
  function leave() { if (leaving) return; leaving = true; view.replaceChildren(); location.replace("signin.html?next=" + encodeURIComponent("dashboard.html" + location.hash)); }
  async function route() {
    const mine = ++turn; let name = location.hash.slice(1); sub = "";
    if (name === "new-key-beta") { name = "new-key"; sub = "beta"; }
    name = OLD[name] || name; if (!VIEWS[name]) name = "overview";
    $$("[data-view]").forEach((a) => { const on = a.dataset.view === (name === "new-key" ? "keys" : name === "security" ? "account" : name); if (on) { a.setAttribute("aria-current", "page"); } else a.removeAttribute("aria-current"); });
    $(".strip .dots")?.classList.toggle("on", Boolean($(".strip .dot-list [aria-current]")));
    const fresh = shown !== location.hash || !view.childNodes.length; if (!fresh) known.clear(); else { view.setAttribute("aria-busy", "true"); toast.hidden = true; }
    // Quick answers go straight in. Anything slower shows its shape first.
    let wait = null; const alive = () => mine === turn, shape = () => { if (!alive() || wait) return; wait = bones(SHAPE[name]); view.replaceChildren(el("h1", { class: "sr" }, "Loading"), wait); }, soon = fresh ? setTimeout(shape, 80) : 0;
    let parts;
    try {
      if (!manager() && !OPEN.includes(name)) parts = [head({ keys: "API keys", "new-key": "API keys", beta: "Beta", activity: "Activity" }[name] || "Webhooks"), notManager()];
      else if (!A.state.two_step && !OPEN.includes(name)) parts = security(true);
      else parts = await steady(() => VIEWS[name](), (...line) => { shape(); if (wait) waiting(wait)(...line); }, alive);
    } catch (err) {
      clearTimeout(soon); if (mine !== turn) return;
      if (err instanceof A.Ended) { leave(); return; }
      parts = [head("This part isn't available"), el("p", {}, err.message), doing("Try again", route)];
    }
    clearTimeout(soon);
    if (mine !== turn) return;
    view.replaceChildren(...parts.flat().filter(Boolean)); view.removeAttribute("aria-busy");
    document.title = ($("h1", view)?.textContent || "Dashboard") + " · LydiaCRM Developers";
    if (fresh && shown) { scrollTo(0, 0); $("h1", view)?.focus({ preventScroll: true }); }
    shown = location.hash;
  }
  addEventListener("hashchange", () => { hold = false; if (A.state?.signed_in) route(); });
  // Signed out in another tab, or as someone else there.
  let who = "";
  document.addEventListener("lydia-account", ({ detail: s }) => {
    // Whoever signed out here is taken to the home page once the server knows.
    if (!s.signed_in) { known.clear(); turn++; view.replaceChildren(); view.removeAttribute("aria-busy"); if (!s.mine) leave(); return; }
    const now = s.user.email + s.workspace.name + s.user.role + s.two_step, changed = who && who !== now; who = now;
    if (changed) known.clear();
    if (changed && !hold) route();
  });
  function begin() {
    // The page brings the overview's shape. Another part starts with its own.
    let name = location.hash.slice(1).replace("-beta", ""); name = OLD[name] || name;
    if (SHAPE[name] && SHAPE[name] !== "stats") view.replaceChildren(el("h1", { class: "sr" }, "Loading"), bones(SHAPE[name]));
    const wait = $(".bones", view) || view;
    steady(() => A.ask(), waiting(wait)).then((s) => { if (s?.signed_in) route(); }, (err) => { view.replaceChildren(head("This part isn't available"), el("p", {}, err.message), doing("Try again", async () => begin())); view.removeAttribute("aria-busy"); });
  }
  const tabs = $(".strip .dots"); if (tabs) dots(tabs, $(".strip .dot-list"));
  begin();
})();
