// Shared behaviour for every Developers page: the phone menu, search, copy
// buttons and the language picker on code samples. It asks for one thing over
// the network: the next page of this site, as soon as its link is touched.
"use strict";
(() => {
  document.documentElement.classList.remove("no-js");
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ------------------------------------------------------------ phone menu
  const menu = $(".menu"), side = $(".side");
  // It slides over the page, which waits behind it.
  const behind = $$(".top,.shell>:not(.side),.foot"), shade = document.createElement("div"); shade.className = "shade"; shade.hidden = true; document.body.append(shade);
  const setMenu = (open) => { side.classList.toggle("open", open); shade.hidden = !open; document.documentElement.classList.toggle("menu-open", open); behind.forEach((n) => { n.inert = open; }); menu.setAttribute("aria-expanded", String(open)); };
  const close = () => { setMenu(false); menu.focus(); };
  if (menu && side) {
    menu.hidden = false;
    menu.addEventListener("click", () => { const open = menu.getAttribute("aria-expanded") !== "true"; setMenu(open); if (open) $("[data-close-menu]", side).focus(); });
    $("[data-close-menu]", side).addEventListener("click", close); shade.addEventListener("click", close);
    // A wider window shows the list beside the page again.
    matchMedia?.("(min-width:1000px)").addEventListener?.("change", () => setMenu(false));
    side.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && side.classList.contains("open")) close(); });
  }

  // The dashboard is made by the files after this one. When a weak network
  // drops one of them, the page says so, tries again, and opens by itself.
  const view = $("#view[aria-busy=true]");
  if (view) {
    let line; const still = (text) => { if (!line) { line = document.createElement("div"); line.className = "wait-line"; line.setAttribute("role", "status"); line.append(document.createElement("span")); view.append(line); } line.firstChild.textContent = text; };
    const slow = setTimeout(() => { if (document.readyState === "loading") still("Your connection is slow. This is still loading."); }, 8000);
    document.addEventListener("DOMContentLoaded", () => clearTimeout(slow));
    let lost = false;
    addEventListener("error", (e) => {
      const src = e.target?.tagName === "SCRIPT" && e.target.src; if (!src || lost) return; lost = true;
      let wait = 2000; const again = () => {
        still(navigator.onLine === false ? "You're offline. This opens by itself once you're connected." : "Waiting for a connection. This opens by itself.");
        setTimeout(() => { const probe = document.createElement("script"); probe.src = src; probe.addEventListener("load", () => location.reload()); probe.addEventListener("error", () => { probe.remove(); again(); }); document.body.append(probe); }, wait); wait = Math.min(wait * 1.6, 15000);
      };
      again();
    }, true);
  }

  // The lists on the home page start closed, also when a browser brings the
  // page back the way it was left.
  addEventListener("pageshow", (e) => { if (e.persisted) $$(".folds>details[open]").forEach((d) => { d.open = false; }); });

  // ------------------------------------------------------------ next page
  const ahead = new Set([location.pathname]);
  const soon = (e) => {
    const a = e.target.closest?.("a[href]"); if (!a || a.origin !== location.origin || !a.pathname.endsWith(".html") || ahead.has(a.pathname) || navigator.connection?.saveData) return;
    ahead.add(a.pathname); const l = document.createElement("link"); l.rel = "prefetch"; l.href = a.pathname; document.head.append(l);
  };
  for (const kind of ["pointerover", "touchstart", "focusin"]) document.addEventListener(kind, soon, { passive: true });

  // ------------------------------------------------- on the way to a page
  // On a slow network the next page takes a while. Its grey shape shows at once,
  // and without a connection it waits here instead of on an error page.
  const main = $("main"); let going = 0;
  const arrive = () => { clearTimeout(going); document.documentElement.classList.remove("leaving"); $$(".going").forEach((n) => n.remove()); };
  const shapes = (offline, stay) => {
    arrive(); const box = document.createElement("div"); box.className = "going bones"; box.innerHTML = '<div aria-hidden="true"><span class="bone title"></span><span class="bone w70"></span><span class="bone w50"></span><span class="bone tall"></span><span class="bone w40"></span><span class="bone w70"></span><span class="bone w50"></span></div><div class="wait-line" role="status"><span></span></div>';
    $(".wait-line span", box).textContent = offline ? "You're offline. The page opens by itself once you're connected." : "Opening the page…";
    if (offline) { const b = document.createElement("button"); b.type = "button"; b.className = "btn quiet small"; b.textContent = "Stay here"; b.addEventListener("click", stay); $(".wait-line", box).append(b); }
    main.append(box); document.documentElement.classList.add("leaving"); scrollTo(0, 0);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]"); if (!main || !a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download") || a.origin !== location.origin || !a.pathname.endsWith(".html") || a.pathname === location.pathname) return;
    if (navigator.onLine !== false) { clearTimeout(going); going = setTimeout(shapes, 250); return; }
    e.preventDefault(); const on = () => { removeEventListener("online", on); location.assign(a.href); }; addEventListener("online", on); shapes(true, () => { removeEventListener("online", on); arrive(); });
  });
  addEventListener("pageshow", (e) => { if (e.persisted) arrive(); }); addEventListener("pagehide", () => clearTimeout(going));

  // ---------------------------------------------------------------- copy
  const clearing = new WeakMap();
  async function copy(text, said) {
    try { await navigator.clipboard.writeText(text); said.textContent = "Copied"; }
    catch { said.textContent = "Could not copy. Select the text instead."; }
    // A second copy starts its own four seconds, so an older timer can't clear it.
    clearTimeout(clearing.get(said)); clearing.set(said, setTimeout(() => { said.textContent = ""; }, 4000));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    const box = b.closest(".codebox,.route,.copyable");
    copy($("code", box).textContent, $(".said", box));
  });

  // ----------------------------------------------------------- drop-downs
  // A list that looks the same on every device, over a real <select> that keeps
  // the value and still sends its own events. Without popover support the plain
  // <select> stays, so nothing depends on this part.
  const canPop = "popover" in HTMLElement.prototype;
  const list = document.createElement("ul"); let source = null, typed = "", typedAt = 0, closedAt = 0, openedAt = 0;
  list.className = "pick-list"; list.id = "pick-list"; list.tabIndex = -1; list.setAttribute("role", "listbox");
  if (canPop) { list.popover = "auto"; document.body.append(list); }
  const point = (li) => { $$("li", list).forEach((x) => x.classList.toggle("on", x === li)); list.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); };
  const choose = (li) => { const { select, button } = source; list.hidePopover(); button.focus(); if (select.value === li.dataset.value) return; select.value = li.dataset.value; for (const t of ["input", "change"]) select.dispatchEvent(new Event(t, { bubbles: true })); };
  function openList(pick) {
    const { select, button, label, marks } = source = pick;
    list.setAttribute("aria-label", label);
    list.replaceChildren(...[...select.options].map((o, i) => {
      const li = document.createElement("li"), name = document.createElement("span");
      li.id = "pick-" + i; li.dataset.value = o.value; li.setAttribute("role", "option"); li.setAttribute("aria-selected", String(o.value === select.value));
      if (marks?.[o.value]) { const b = document.createElement("b"); b.textContent = marks[o.value]; b.setAttribute("aria-hidden", "true"); li.append(b); }
      name.textContent = o.textContent; li.append(name); return li;
    }));
    (button.closest("dialog") || document.body).append(list); list.showPopover();
    const at = button.getBoundingClientRect(), gap = 6, edge = 8, width = document.documentElement.clientWidth;
    openedAt = at.top;
    list.style.minWidth = at.width + "px"; list.style.maxHeight = "";
    const size = list.getBoundingClientRect(), below = innerHeight - at.bottom - gap - edge, above = at.top - gap - edge, up = size.height > below && above > below;
    list.style.maxHeight = Math.max(120, up ? above : below) + "px";
    const frame = button.closest(".codebox")?.getBoundingClientRect().right ?? width - edge;
    list.style.left = Math.max(edge, at.left + size.width > frame ? at.right - size.width : at.left) + "px";
    list.style.top = (up ? Math.max(edge, at.top - gap - Math.min(size.height, above)) : at.bottom + gap) + "px";
    button.setAttribute("aria-expanded", "true"); list.focus({ preventScroll: true }); point($("[aria-selected=true]", list) || list.firstChild);
  }
  list.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) choose(li); });
  list.addEventListener("pointermove", (e) => { const li = e.target.closest("li"); if (li && !li.classList.contains("on")) point(li); });
  list.addEventListener("toggle", (e) => { if (e.newState === "closed" && source) { source.button.setAttribute("aria-expanded", "false"); closedAt = Date.now(); } });
  // A list that stayed put while its button moved away would point at nothing.
  addEventListener("scroll", (e) => { if (canPop && e.target !== list && list.matches(":popover-open") && Math.abs(source.button.getBoundingClientRect().top - openedAt) > 8) list.hidePopover(); }, true);
  addEventListener("resize", () => { if (canPop && list.matches(":popover-open")) list.hidePopover(); });
  list.addEventListener("keydown", (e) => {
    const all = $$("li", list), i = all.findIndex((x) => x.classList.contains("on"));
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); point(all[Math.max(0, Math.min(to, all.length - 1))]); }
    else if (e.key === "Enter" || (e.key === " " && !typed)) { e.preventDefault(); choose(all[i]); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); list.hidePopover(); source.button.focus(); }
    else if (e.key === "Tab") { list.hidePopover(); source.button.focus(); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      typed = (Date.now() - typedAt > 700 ? "" : typed) + e.key.toLowerCase(); typedAt = Date.now(); setTimeout(() => { if (Date.now() - typedAt >= 700) typed = ""; }, 720);
      const hit = all.find((x) => x.lastChild.textContent.toLowerCase().startsWith(typed)); if (hit) point(hit);
    }
  });
  function dropDown(select, label, marks) {
    if (!canPop) return () => {};
    const button = document.createElement("button"), mark = document.createElement("b"), name = document.createElement("span"), pick = { select, button, label, marks };
    button.type = "button"; button.className = "pick"; button.setAttribute("aria-haspopup", "listbox"); button.setAttribute("aria-expanded", "false"); mark.setAttribute("aria-hidden", "true");
    if (marks) button.append(mark); button.append(name);
    const sync = () => { const o = select.selectedOptions[0]; name.textContent = o ? o.textContent : ""; mark.textContent = marks?.[select.value] || ""; button.setAttribute("aria-label", label + ": " + name.textContent); };
    // Pressing the button while the list is open closes it first, so do not open it again.
    button.addEventListener("click", () => { if (source?.button === button && Date.now() - closedAt < 250) return; openList(pick); });
    button.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); openList(pick); } });
    select.addEventListener("change", sync); select.hidden = true; select.after(button); sync();
    return sync;
  }
  $$("select[data-pick]").forEach((s) => { const label = s.closest("label"), sync = dropDown(s, s.dataset.pick); if (canPop && label) { label.htmlFor = s.id + "-pick"; s.nextElementSibling.id = s.id + "-pick"; } s.addEventListener("lydia-sync", sync); });

  // ------------------------------------------------- samples and language
  // The chosen language is kept for this visit only.
  let language = "curl";
  try { language = sessionStorage.getItem("lydia-language") || "curl"; } catch { /* storage is off */ }
  const S = window.LydiaSamples;
  if (S && !S.LANGUAGES.some(([k]) => k === language)) language = "curl";
  const boxes = [], MARKS = { curl: "$_", python: "Py", node: "JS", php: "php", go: "Go", java: "Jv", ruby: "Rb" };
  function draw(box) { box.code.textContent = box.text(language); box.select.value = language; box.sync?.(); }
  function setLanguage(next) {
    language = next; try { sessionStorage.setItem("lydia-language", next); } catch { /* storage is off */ }
    boxes.forEach(draw);
    document.dispatchEvent(new CustomEvent("lydia-language", { detail: next }));
  }
  function picker(root, text) {
    const select = document.createElement("select"); select.setAttribute("aria-label", "Language");
    S.LANGUAGES.forEach(([k, label]) => { const o = document.createElement("option"); o.value = k; o.textContent = label; select.append(o); });
    select.addEventListener("change", () => setLanguage(select.value));
    $(".codebar .name", root).after(select);
    const box = { code: $("code", root), select, text, sync: dropDown(select, "Language", MARKS) }; boxes.push(box); draw(box); return box;
  }
  if (S) {
    const contracts = new Map((window.LydiaContracts || []).map((c) => [c.id, c]));
    $$("[data-sample]").forEach((el) => {
      const c = contracts.get(el.dataset.sample) || JSON.parse(el.dataset.contract || "null");
      if (c) picker(el, (lang) => S.build(c, lang, c.example));
    });
    $$("[data-languages]").forEach((el) => {
      const all = Object.fromEntries($$("template", el).map((t) => [t.dataset.lang, t.content.textContent]));
      picker(el, (lang) => all[lang] || all.curl || Object.values(all)[0]);
    });
  }

  // -------------------------------------------------------------- search
  const dialog = $("#finder"), index = window.LydiaIndex || [];
  if (dialog && dialog.showModal && index.length) {
    const input = $("input", dialog), list = $("ul", dialog), count = $("[role=status]", dialog);
    const words = (t) => t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const render = () => {
      const terms = words(input.value);
      const found = index.filter(([title, about]) => { const hay = (title + " " + about).toLowerCase(); return terms.every((t) => hay.includes(t)); })
        .sort((a, b) => terms.filter((t) => b[0].toLowerCase().includes(t)).length - terms.filter((t) => a[0].toLowerCase().includes(t)).length).slice(0, terms.length ? 30 : 8);
      list.replaceChildren(...found.map(([title, about, href]) => {
        const li = document.createElement("li"), a = document.createElement("a"), small = document.createElement("small");
        a.href = href; a.textContent = title; small.textContent = about; a.append(small); li.append(a); return li;
      }));
      count.textContent = found.length ? (terms.length ? found.length + (found.length === 1 ? " result" : " results") : "") : "Nothing matches. Try a shorter word, such as invoice or webhook.";
    };
    const open = () => { dialog.showModal(); input.value = ""; render(); input.focus(); };
    $$("[data-find]").forEach((b) => { b.hidden = false; b.addEventListener("click", open); });
    input.addEventListener("input", render);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("a", list)?.click(); } else if (e.key === "ArrowDown") { e.preventDefault(); $("a", list)?.focus(); } });
    list.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; e.preventDefault();
      const all = $$("a", list), i = all.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1); (i < 0 ? input : all[Math.min(i, all.length - 1)]).focus();
    });
    list.addEventListener("click", (e) => { if (e.target.closest("a")) dialog.close(); });
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && !$("dialog[open]")) { e.preventDefault(); open(); } });
  }
  window.LydiaPortal = { picker, copy, setLanguage, get language() { return language; } };
})();
