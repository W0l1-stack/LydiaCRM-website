// Shared behaviour for every Developers page: the phone menu, search, copy
// buttons and the language picker on code samples. No network requests.
"use strict";
(() => {
  document.documentElement.classList.remove("no-js");
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ------------------------------------------------------------ phone menu
  const menu = $(".menu"), side = $(".side");
  const setMenu = (open) => { side.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); };
  if (menu && side) {
    menu.hidden = false;
    menu.addEventListener("click", () => { const open = menu.getAttribute("aria-expanded") !== "true"; setMenu(open); if (open) $("a", side).focus(); });
    side.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && side.classList.contains("open")) { setMenu(false); menu.focus(); } });
  }

  // ---------------------------------------------------------------- copy
  async function copy(text, said) {
    try { await navigator.clipboard.writeText(text); said.textContent = "Copied"; }
    catch { said.textContent = "Could not copy. Select the text instead."; }
    setTimeout(() => { said.textContent = ""; }, 4000);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    const box = b.closest(".codebox,.route,.copyable");
    copy($("code", box).textContent, $(".said", box));
  });

  // ------------------------------------------------- samples and language
  // The chosen language is kept for this visit only.
  let language = "curl";
  try { language = sessionStorage.getItem("lydia-language") || "curl"; } catch { /* storage is off */ }
  const S = window.LydiaSamples;
  if (S && !S.LANGUAGES.some(([k]) => k === language)) language = "curl";
  const boxes = [];
  function draw(box) { box.code.textContent = box.text(language); box.select.value = language; }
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
    const box = { code: $("code", root), select, text }; boxes.push(box); draw(box); return box;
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
