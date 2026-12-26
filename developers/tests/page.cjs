// Opens one page of the site in jsdom and runs its own scripts. It notes where
// the page would go next instead of going there. `store` stands for what the
// browser keeps for this site between pages (localStorage).
"use strict";
const fs = require("node:fs"), path = require("node:path"), { JSDOM, VirtualConsole } = require(process.env.JSDOM || "jsdom");
const root = path.resolve(__dirname, ".."), text = (f) => fs.readFileSync(path.join(root, f), "utf8");
const API = "https://lydiacrm.duckdns.org";
function open(address, { site = "https://site.example.test", fetcher, store = {}, api = API } = {}) {
  const went = [], problems = [], copied = [], virtualConsole = new VirtualConsole(); virtualConsole.on("jsdomError", (e) => { if (!/scrollTo|navigation/.test(e.message)) problems.push(e.message); });
  const file = address.split(/[?#]/)[0], html = text(file);
  const dom = new JSDOM(html.replace(/<script src="[^"]+"><\/script>/g, ""), {
    url: site + "/developers/" + address, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole,
    beforeParse(w) {
      w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {}; w.matchMedia ||= () => ({ matches: false });
      w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); }; w.HTMLDialogElement.prototype.close = function (v) { if (v !== undefined) this.returnValue = v; this.removeAttribute("open"); this.dispatchEvent(new w.Event("close")); };
      Object.defineProperty(w.navigator, "clipboard", { value: { writeText: async (t) => { copied.push(t); } } });
      w.fetch = fetcher || (async () => { throw new TypeError("Failed to fetch"); });
      for (const [k, v] of Object.entries(store)) w.localStorage.setItem(k, v);
    },
  });
  const w = dom.window, real = w.location, keep = () => { for (const k of Object.keys(store)) delete store[k]; for (let i = 0; i < w.localStorage.length; i++) store[w.localStorage.key(i)] = w.localStorage.getItem(w.localStorage.key(i)); };
  const go = (to) => { keep(); went.push(to); };
  w.__at = { get hostname() { return real.hostname; }, get pathname() { return real.pathname; }, get search() { return real.search; }, get href() { return real.href; }, get hash() { return real.hash; }, set hash(h) { real.hash = h; }, replace: go, assign: go };
  for (const [, src] of html.matchAll(/<script src="([^"?]+)[^"]*">/g)) w.eval(/^(account|account-forms|signin|dashboard|manage|api-tester)\.js$/.test(src) ? `(function(location){${text(src).replaceAll(API, api)}\n})(window.__at)` : text(src));
  const $ = (s, r = w.document) => r.querySelector(s), $$ = (s, r = w.document) => [...r.querySelectorAll(s)];
  const submit = (s) => { const f = typeof s === "string" ? $(s) : s; f.dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true })); };
  // What waits behind three dots is pressed the way a person would: dots first.
  const press = (label, r) => { const held = $$(".dot-list button,.dot-list a", r).find((n) => n.textContent.trim() === label); if (held?.closest("[hidden]")) held.closest(".dot-box").querySelector(".dots").click(); const b = $$("button,a", r).find((n) => n.textContent.trim() === label && !n.closest("[hidden]")); if (!b) throw new Error(`No “${label}” in: ${(r || $("main")).textContent.slice(0, 300)}`); b.click(); return b; };
  const change = (n, v) => { if (typeof v === "boolean") n.checked = v; else n.value = v; n.dispatchEvent(new w.Event("change", { bubbles: true })); };
  return { w, $, $$, submit, press, change, went, problems, copied, store, keep, close: () => w.close() };
}
const until = async (what, fn, tries = 200) => { for (let i = 0; i < tries; i++) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 50)); } throw new Error("Timed out: " + what); };
module.exports = { open, until, root, text, API };
