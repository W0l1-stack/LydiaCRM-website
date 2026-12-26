// Who is signed in to the Developers site, on every page.
//
// How it stays signed in, and what that cannot do:
// - The lasting part is a cookie on the LydiaCRM API that no script can read. It
//   buys one thing: a token of 30 minutes for keys and webhooks. The token lives
//   in this tab's memory and is never stored, logged or put in a URL.
// - This browser remembers the person's name, email and workspace, so that the
//   header does not flicker. They open nothing: the server is asked before
//   anything private shows.
// - The API address is fixed here, never read from the page address, so a
//   crafted link can't send a password elsewhere.
"use strict";
(() => {
  const API = "https://lydiacrm.duckdns.org/api/v1", CRM = new URL(API).origin, SITE = "https://developers.lydiacrm.duckdns.org/developers/";
  const NOTE = "lydia-developers", RECHECK = 5 * 60 * 1000;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = location.pathname.split("/").pop() || "index.html";

  // Sign-in works at one address only. A copy on GitHub Pages shares its origin
  // with other sites, so its account links and pages lead to the official one.
  if (/(^|\.)github\.io$/.test(location.hostname)) {
    $$("a[data-account]").forEach((a) => { a.href = SITE + a.getAttribute("href"); });
    if (/^(signin|signup|dashboard|manage)\.html$/.test(page)) location.replace(SITE + page + location.search + location.hash);
    return;
  }

  // Builds a node. Text always goes in as text, never as HTML.
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) node.append(c.nodeType ? c : document.createTextNode(String(c)));
    return node;
  }

  // ------------------------------------------------------------- the server
  class Ended extends Error { constructor() { super("Your sign-in ended. Sign in again to carry on."); this.code = "signed_out"; } }
  let state = null, token = "", tokenEnds = 0, asking = null, turn = 0;
  async function send(method, path, body, { cookie = false, bearer = "", keepalive = false } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (bearer) headers.Authorization = "Bearer " + bearer;
    let res;
    // A question waits 25 seconds at most, so that a dead connection is noticed.
    const asks = method === "GET" || path === "/auth/console/session"; let timer = 0;
    try {
      const going = fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: cookie ? "include" : "omit", keepalive, cache: "no-store", referrerPolicy: "no-referrer" });
      res = await (asks ? Promise.race([going, new Promise((_, no) => { timer = setTimeout(no, 25000); })]) : going);
    }
    catch { throw Object.assign(new Error("LydiaCRM can't be reached right now. Check your connection and try again. Nothing was changed."), { code: "offline" }); } finally { clearTimeout(timer); }
    const json = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) throw Object.assign(new Error(says(json?.error, res.status)), { code: json?.error?.code, status: res.status });
    return json?.data;
  }
  // The server's own words, except where a person needs the next step instead.
  const says = (error, status) => ({
    trial_expired: "The free trial of this workspace has ended, so nothing can be created or changed. Choose a plan in LydiaCRM to carry on.",
    rate_limited: "Too many tries in a short time. Wait a minute, then try again.",
    invalid_credentials: "That email and password don't match. Check both and try again.",
    mfa_code: "That code isn't right. Use the newest one in your app.",
    mfa_locked: "Too many wrong codes. Wait 15 minutes, then try again.",
    mfa_challenge: "That took too long, so please sign in again.",
    account_suspended: "This workspace is suspended. Contact LydiaCRM support.",
  })[error?.code] || ((status >= 500 && status !== 502) || !error?.message ? "LydiaCRM is busy right now. Give it a moment, check whether this went through, then try again." : "") || (error?.message ? error.message[0].toUpperCase() + error.message.slice(1) + (/[.!?]$/.test(error.message) ? "" : ".") : "");

  // -------------------------------------------------------------- the state
  const read = () => { try { return JSON.parse(localStorage.getItem(NOTE)); } catch { return null; } };
  const note = (s) => { try { if (s) localStorage.setItem(NOTE, JSON.stringify({ name: s.user.name, email: s.user.email, workspace: s.workspace.name, at: Date.now() })); else localStorage.removeItem(NOTE); } catch { /* storage is off: the header fills in a moment later */ } };
  function take(next, mine = false) {
    turn++;
    if (next?.signed_in) { state = next; token = next.tokens.access_token; tokenEnds = Date.now() + (next.tokens.expires_in - 60) * 1000; note(state); }
    else { state = { signed_in: false, mine }; token = ""; note(null); }
    draw();
    document.dispatchEvent(new CustomEvent("lydia-account", { detail: state }));
    return state;
  }
  // Pages and tabs ask at the same moment, so one question serves them all.
  function ask() {
    const mine = turn;
    asking ||= send("POST", "/auth/console/session", undefined, { cookie: true }).then((s) => (mine === turn ? take(s) : state)).finally(() => { asking = null; });
    return asking;
  }
  // One call as the signed-in person. A token that ran out is renewed quietly.
  async function call(method, path, body, options = {}) {
    if (!token || Date.now() > tokenEnds) await ask();
    if (!token) throw new Ended();
    const used = token, person = state.user.email;
    try { return await send(method, path, body, { ...options, bearer: used }); }
    catch (err) {
      if (err.status !== 401 || /^mfa_|wrong_password/.test(err.code || "")) throw err;
      if (token === used) { token = ""; await ask(); }
      if (!token || state.user.email !== person) throw new Ended();
      return send(method, path, body, { ...options, bearer: token });
    }
  }
  async function signOut({ everywhere = false } = {}) {
    const bearer = token;
    // The page clears at once and the server is told straight after. Nothing
    // may leave the page in between, or the browser could drop that call.
    if (!everywhere) take(null, true);
    await send("POST", "/auth/console/logout" + (everywhere ? "?everywhere=1" : ""), undefined, { cookie: true, bearer, keepalive: true });
    if (everywhere) take(null, true);
  }

  // ------------------------------------------------------------- the header
  // Where to come back to after signing in: a page of this site, or nothing.
  const LOCAL = /^(index|quickstart|sandbox|api-reference|beta|incoming-webhooks|outgoing-webhooks|dashboard)\.html(#[\w-]{1,60})?$/;
  const here = () => { const h = page + location.hash; return LOCAL.test(h) && h !== "index.html" ? "?next=" + encodeURIComponent(h) : ""; };
  const next = () => { const n = new URLSearchParams(location.search).get("next") || ""; return LOCAL.test(n) ? n : "dashboard.html"; };
  const initials = (name, email) => ((name || email || "?").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("") || "?").toUpperCase();
  const spot = $("#session");
  function draw() {
    if (!spot) return;
    const who = state?.signed_in ? { name: state.user.name, email: state.user.email, workspace: state.workspace.name } : state ? null : read();
    document.documentElement.classList.toggle("signed-in", Boolean(who));
    if (!who) {
      if (spot.dataset.is !== "out") { spot.dataset.is = "out"; spot.replaceChildren(el("a", { class: "btn plain small", href: "signin.html" }, "Sign in"), el("a", { class: "btn small join", href: "signup.html" }, "Create account")); }
      $$("a", spot).forEach((a) => { a.href = a.getAttribute("href").split("?")[0] + here(); });
      return;
    }
    if (spot.dataset.is === who.email + who.name + who.workspace) return;
    spot.dataset.is = who.email + who.name + who.workspace;
    const list = el("div", { class: "me-list", id: "me-list", hidden: true },
      el("p", {}, el("b", {}, who.name || who.email), el("span", {}, who.email), el("span", {}, who.workspace)),
      el("a", { href: "dashboard.html" }, "Dashboard"), el("a", { href: "dashboard.html#keys" }, "API keys"), el("a", { href: "dashboard.html#account" }, "Account"), el("a", { href: CRM }, "Open LydiaCRM"),
      el("button", { type: "button", onclick: async () => { show(false); try { await signOut(); location.assign("index.html"); } catch { left(); } } }, "Sign out"));
    const button = el("button", { type: "button", class: "me", "aria-expanded": "false", "aria-controls": "me-list", "aria-label": "Your account: " + (who.name || who.email), onclick: () => show(list.hidden) }, el("b", { "aria-hidden": "true" }, initials(who.name, who.email)));
    const show = (open) => { list.hidden = !open; button.setAttribute("aria-expanded", String(open)); if (open) $("a", list).focus(); };
    spot.replaceChildren(el("a", { class: "btn small dash", href: "dashboard.html" }, "Dashboard"), el("div", { class: "me-box" }, button, list));
    $(".me-box", spot).addEventListener("keydown", (e) => { if (e.key === "Escape" && !list.hidden) { show(false); button.focus(); } });
    $(".me-box", spot).addEventListener("focusout", (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) show(false); });
    list.addEventListener("click", (e) => { if (e.target.closest("a")) show(false); });
  }
  document.addEventListener("click", (e) => { const box = $(".me-box"); if (box && !box.contains(e.target)) { const l = $(".me-list", box); if (!l.hidden) { l.hidden = true; $(".me", box).setAttribute("aria-expanded", "false"); } } });
  // Signed out here, but the server never heard: say so, because the cookie is
  // still good on this browser.
  const left = () => { const old = $("#left"); old?.remove(); document.body.append(el("div", { id: "left", class: "toast bad", role: "alert" }, "LydiaCRM couldn't be reached, so you may still be signed in on this browser. ", el("button", { type: "button", class: "btn quiet small", onclick: async (e) => { e.target.disabled = true; try { await signOut(); location.assign("index.html"); } catch { e.target.disabled = false; } } }, "Try again"))); };
  // Another tab signed out, or someone else signed in there.
  addEventListener("storage", (e) => { if (e.key !== NOTE && e.key !== null) return; const n = read(); if (!n && state?.signed_in) take(null); else if (n && n.email !== state?.user?.email) { state = null; token = ""; ask().catch(() => {}); } });
  addEventListener("hashchange", draw);

  window.LydiaAccount = { el, send, call, ask, take, signOut, left, next, draw, CRM, Ended, get state() { return state; } };
  draw();
  // The reading pages need no sign-in. They check one that this browser
  // remembers, at most once in five minutes.
  const known = read();
  if (known && !/^(signin|signup|dashboard|manage)\.html$/.test(page) && Date.now() - known.at > RECHECK) ask().catch(() => {});
})();
