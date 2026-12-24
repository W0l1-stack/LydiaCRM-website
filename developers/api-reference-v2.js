
"use strict";
(() => {
  const directory = document.querySelector(".api-directory");
  const pane = document.querySelector(".api-pane");
  const grid = document.querySelector(".api-grid");
  const search = document.getElementById("api-find");
  const count = document.getElementById("api-find-count");
  const empty = document.getElementById("api-empty");
  const evidence = document.getElementById("api-evidence");
  const method = document.getElementById("api-method");
  if (!directory || !pane || !search || !count || !empty) return;
  const compact = matchMedia("(max-width: 580px)");
  const buttons = [...directory.querySelectorAll("[data-filter]")];
  const groups = [...directory.querySelectorAll("[data-group]")];
  const rows = [...directory.querySelectorAll("[data-id]")];
  const details = new Map([...pane.querySelectorAll("[data-detail]")].map(el => [el.dataset.detail, el]));
  const navLinks = [...document.querySelectorAll(".api-module")];
  const legacyAnchors = {
    "list-contacts": "get-contacts",
    "read-contact": "get-contacts-id",
    "create-contact": "post-contacts",
    "read-ai-work": "get-ai-work",
  };
  let stage = "all";
  let selected = rows[0]?.dataset.id;
  let manualSelection = false;
  const normalize = text => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9/{}-]+/g," ").trim();
  function showDetail(id, moveFocus = false) {
    if (!details.has(id)) return false;
    selected = id;
    for (const [key, el] of details) el.hidden = key !== id;
    for (const row of rows) {
      const link = row.querySelector("a");
      if (row.dataset.id === id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    grid.classList.toggle("api-has-selection", manualSelection);
    pane.scrollTo({top:0});
    if (moveFocus) {
      if (compact.matches) pane.scrollIntoView({block:"start"});
      const title = details.get(id).querySelector("h3");
      title.tabIndex = -1;
      title.focus({preventScroll:true});
    }
    document.dispatchEvent(new CustomEvent("lydia-api-select", {detail:{id, article:details.get(id)}}));
    return true;
  }
  function setHash(id) {
    if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
  }
  function updateList(selectVisible = true) {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    let total = 0;
    let first = null;
    let selectedVisible = false;
    for (const group of groups) {
      const family = group.querySelector("h3").textContent;
      let visible = 0;
      for (const row of group.querySelectorAll("[data-id]")) {
        const haystack = normalize(family + " " + row.textContent + " " + row.dataset.id + " " + (row.dataset.statusSearch ?? "") + " " + (row.dataset.scope ?? ""));
        const match = (stage === "all" || row.dataset.stage === stage) && (!evidence || evidence.value === "all" || row.dataset.evidence === evidence.value) && (!method || method.value === "all" || row.dataset.method === method.value) && terms.every(term => haystack.includes(term));
        row.hidden = !match;
        if (match) {
          visible++;
          total++;
          first ??= row.dataset.id;
          if (row.dataset.id === selected) selectedVisible = true;
        }
      }
      group.hidden = visible === 0;
      group.querySelector(".api-group-count").textContent = visible + (visible === 1 ? " operation" : " operations");
      const nav = navLinks.find(link => link.dataset.module === group.dataset.group);
      if (nav) {
        nav.hidden = visible === 0;
        nav.lastElementChild.textContent = String(visible);
      }
    }
    pane.hidden = total === 0;
    empty.hidden = total !== 0;
    empty.querySelector("strong").textContent = stage === "legacy" && !terms.length ? "No legacy operations" : "No operations match";
    empty.querySelector("p").textContent = stage === "legacy" && !terms.length ? "No LydiaCRM operations in this catalog are classified as legacy." : "Try a shorter search or choose a different stage.";
    count.textContent = total + (total === 1 ? " operation" : " operations");
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === stage)));
    if (selectVisible && first && !selectedVisible) showDetail(first);
    grid.classList.toggle("api-has-selection", manualSelection);
  }
  function browse(resetSearch = false) {
    manualSelection = false;
    if (resetSearch) { stage = "all"; search.value = ""; if (evidence) evidence.value = "all"; if (method) method.value = "all"; }
    updateList();
  }
  function navigateHash() {
    let raw = location.hash.slice(1);
    try { raw = decodeURIComponent(raw); } catch { return; }
    if (raw === "operations" || raw.startsWith("module-")) { browse(true); return; }
    if (raw === "beta") {
      browse(true); stage = "beta"; updateList();
      directory.scrollIntoView({block:"start"}); return;
    }
    const id = Object.prototype.hasOwnProperty.call(legacyAnchors, raw) ? legacyAnchors[raw] : raw;
    if (!details.has(id)) { browse(); return; }
    manualSelection = true;
    stage = "all"; search.value = ""; if (evidence) evidence.value = "all"; if (method) method.value = "all"; updateList(false);
    showDetail(id);
    if (compact.matches) pane.scrollIntoView({block:"start"});
  }
  for (const btn of buttons) btn.addEventListener("click", () => {
    stage = btn.dataset.filter;
    manualSelection = false;
    updateList();
  });
  search.addEventListener("input", () => { manualSelection = false; updateList(); });
  evidence?.addEventListener("change", () => { manualSelection = false; updateList(); });
  method?.addEventListener("change", () => { manualSelection = false; updateList(); });
  document.getElementById("api-reset").addEventListener("click", () => { browse(true); search.focus(); });
  directory.addEventListener("click", ev => {
    const link = ev.target.closest("[data-operation]");
    if (!link || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
    ev.preventDefault();
    manualSelection = true;
    setHash(link.dataset.operation);
    showDetail(link.dataset.operation,true);
  });
  pane.querySelector(".api-back")?.addEventListener("click", ev => {
    ev.preventDefault();
    setHash("operations");
    browse();
    directory.scrollIntoView({block:"start"});
    search.focus({preventScroll:true});
  });
  navLinks.forEach(link => link.addEventListener("click", () => browse(true)));
  document.querySelector(".beta-jump")?.addEventListener("click", ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault();
    setHash("beta");
    navigateHash();
    search.focus({preventScroll:true});
  });
  addEventListener("hashchange", navigateHash);
  addEventListener("popstate", navigateHash);
  for (const panel of pane.querySelectorAll(".api-quick-detail details")) {
    if (!navigator.clipboard?.writeText) continue;
    const pre = panel.querySelector("pre");
    const code = pre?.querySelector("code");
    if (!pre || !code) continue;
    const copy = document.createElement("button"), status = document.createElement("span");
    copy.className = "api-copy"; copy.type = "button"; copy.textContent = "Copy example";
    status.className = "api-copy-status"; status.setAttribute("aria-live","polite");
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(code.textContent); status.textContent = "Copied"; }
      catch { status.textContent = "Select and copy the example"; }
    });
    pre.before(copy,status);
  }
  for (const code of pane.querySelectorAll("[data-copyable]")) {
    const button = document.createElement("button"), status = document.createElement("span");
    button.type = "button"; button.className = "api-copy"; button.textContent = "Copy " + code.dataset.copyable;
    status.className = "api-copy-status"; status.setAttribute("aria-live","polite");
    button.addEventListener("click",async()=>{ try { await navigator.clipboard.writeText(code.textContent); status.textContent = "Copied"; } catch { status.textContent = "Select and copy the text"; } });
    (code.closest("pre") || code).before(button,status);
  }
  showDetail(selected);
  navigateHash();
})();
