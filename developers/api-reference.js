// API reference: the searchable directory, and one endpoint at a time.
// Every endpoint is in the page already, so links and search engines work
// without this script. No network requests.
"use strict";
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const dir = $("#operations"), detail = $("#details");
  const search = $("#api-find"), stage = $("#api-stage"), method = $("#api-method"), count = $("#api-count"), empty = $("#api-empty");
  const rows = $$("[data-op]", dir), groups = $$("[data-group]", dir), articles = new Map($$(".op", detail).map((a) => [a.id, a]));
  const legacy = { "list-contacts": "get-contacts", "read-contact": "get-contacts-id", "create-contact": "post-contacts", "read-ai-work": "get-ai-work" };
  const title = document.title; let opened = false;

  // The drop-downs show what the filters hold, also when a link or Clear set them.
  const sync = () => [stage, method].forEach((s) => s.dispatchEvent(new Event("lydia-sync")));
  function filter() {
    sync();
    const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean); let total = 0;
    for (const g of groups) {
      let n = 0;
      for (const li of $$("[data-op]", g)) {
        const hay = li.dataset.words, ok = (stage.value === "all" || li.dataset.stage === stage.value) && (method.value === "all" || li.dataset.method === method.value) && terms.every((t) => hay.includes(t));
        li.hidden = !ok; if (ok) n++;
      }
      g.hidden = !n; total += n; $("h2 span", g).textContent = n + (n === 1 ? " operation" : " operations");
    }
    // Closed until asked: a search or a filter opens what it found.
    const narrowed = terms.length || stage.value !== "all" || method.value !== "all"; if (narrowed || opened) groups.forEach((g) => { g.open = Boolean(narrowed) && !g.hidden; }); opened = Boolean(narrowed);
    count.textContent = total + (total === 1 ? " operation" : " operations"); empty.hidden = total > 0;
  }
  function tree(id) {
    $$(".tree a").forEach((a) => { if (a.hash === "#" + id) { a.setAttribute("aria-current", "true"); a.closest("details").open = true; } else a.removeAttribute("aria-current"); });
  }
  function show(id, focus) {
    articles.forEach((a, key) => { a.hidden = key !== id; });
    dir.hidden = !!id; detail.hidden = !id; tree(id);
    document.title = id ? $("h1,h2", articles.get(id)).textContent + " · " + title : title;
    if (focus) { const h = id ? $(".op-title", articles.get(id)) : $("h1", dir); h.tabIndex = -1; h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  }
  function route(focus) {
    let raw = location.hash.slice(1); try { raw = decodeURIComponent(raw); } catch { raw = ""; }
    const id = legacy[raw] || raw;
    if (articles.has(id)) return show(id, focus);
    show(null, focus);
    if (raw === "beta" || raw === "quickstart") { stage.value = raw; filter(); }
    else if (raw.startsWith("module-")) { stage.value = "all"; search.value = ""; filter(); const g = document.getElementById(raw); if (g) { g.open = true; g.scrollIntoView(); } }
  }
  [search, stage, method].forEach((el) => el.addEventListener("input", filter));
  $("#api-reset").addEventListener("click", () => { search.value = ""; stage.value = method.value = "all"; filter(); search.focus(); });
  const asked = new URLSearchParams(location.search).get("q"); if (asked) search.value = asked.slice(0, 80);
  addEventListener("hashchange", () => route(true));
  $(".tools").hidden = false;
  filter(); route(false);
  window.LydiaReference = { show, rows };
})();
