// Parts that signing in, signing up and the dashboard share: errors beside a
// form, a password that can be shown, and turning two-step sign-in on.
"use strict";
(() => {
  const A = window.LydiaAccount; if (!A) return;
  const { el } = A;

  // Runs a form's work once at a time, and puts what went wrong beside it.
  function work(form, fn) {
    const out = form.querySelector(".form-error"), button = form.querySelector("[type=submit]"), label = button.textContent;
    let busy = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); if (busy) return;
      const wrong = [...form.elements].find((i) => i.willValidate && !i.checkValidity());
      form.querySelectorAll("[aria-invalid]").forEach((i) => i.removeAttribute("aria-invalid"));
      if (wrong) { out.textContent = wrong.dataset.need || wrong.validationMessage; wrong.setAttribute("aria-invalid", "true"); wrong.focus(); return; }
      busy = true; out.textContent = ""; button.setAttribute("aria-busy", "true"); button.textContent = button.dataset.busy || "One moment…";
      try { await fn(Object.fromEntries(new FormData(form)), form); }
      catch (err) { out.replaceChildren(err.node || err.message); out.scrollIntoView({ block: "nearest" }); }
      finally { busy = false; button.removeAttribute("aria-busy"); button.textContent = label; }
    });
    button.disabled = false;
  }
  // A Show button beside each password.
  function reveal(root) {
    root.querySelectorAll("input[type=password]").forEach((input) => {
      const b = el("button", { type: "button", class: "show", "aria-label": "Show the password", "aria-pressed": "false", onclick: () => { const on = input.type === "password"; input.type = on ? "text" : "password"; b.textContent = on ? "Hide" : "Show"; b.setAttribute("aria-pressed", String(on)); } }, "Show");
      const box = el("span", { class: "secret-box" }); input.before(box); box.append(input, b);
      input.form.addEventListener("submit", () => { input.type = "password"; b.textContent = "Show"; b.setAttribute("aria-pressed", "false"); });
    });
  }
  async function copy(text, button) {
    const before = button.dataset.label ||= button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; } catch { button.textContent = "Select it to copy"; }
    clearTimeout(button.timer); button.timer = setTimeout(() => { button.textContent = before; }, 3000);
  }

  // Two-step sign-in, set up without leaving the site. `begin` asks the server
  // for the secret and `finish` sends the first code; both differ between a new
  // sign-in and someone already in. `done` runs once the codes are saved.
  function twoStep(box, { begin, finish, done }) {
    const start = el("button", { type: "button", class: "btn", onclick: async () => {
      start.disabled = true; problem.textContent = "";
      try { scan(await begin()); } catch (err) { start.disabled = false; problem.textContent = err.message; }
    } }, "Set it up");
    const problem = el("p", { class: "form-error", role: "alert" });
    box.replaceChildren(el("p", {}, "You need a free authenticator app on your phone, such as Google Authenticator, Microsoft Authenticator or Authy. It takes about a minute."), start, problem);

    function scan({ secret, uri, qr }) {
      const spaced = secret.match(/.{1,4}/g).join(" ");
      const key = el("button", { type: "button", class: "btn quiet small", onclick: () => copy(secret, key) }, "Copy the key");
      const form = el("form", { method: "post", novalidate: true },
        el("label", { for: "ts-code" }, "Type the 6 digits that the app shows"),
        el("input", { id: "ts-code", name: "code", class: "code", inputmode: "numeric", autocomplete: "one-time-code", pattern: "\\s*(\\d\\s*){6}", maxlength: "9", required: true, "data-need": "Type the 6 digits from your app." }),
        el("p", { class: "form-error", role: "alert" }), el("button", { type: "submit", class: "btn", "data-busy": "Checking…" }, "Turn it on"));
      box.replaceChildren(el("ol", { class: "ts-steps" },
        el("li", {}, el("b", {}, "Add LydiaCRM to your authenticator app"),
          el("p", { class: "on-phone" }, "On this phone, open it in the app, or copy the key into the app yourself."),
          el("p", { class: "on-desk" }, "Scan this picture with the app, or type the key into it."),
          qr ? el("img", { class: "qr on-desk", src: qr, alt: "QR code for your authenticator app", width: "200", height: "200" }) : null,
          el("p", { class: "ts-key" }, el("a", { class: "btn small on-phone", href: uri }, "Open my app"), " ", key), el("code", { class: "ts-secret" }, spaced)),
        el("li", {}, form)));
      work(form, async ({ code }) => saved((await finish(code.replace(/\s/g, ""))).recovery_codes));
      if (matchMedia("(min-width:760px)").matches) form.elements.code.focus();
    }
    function saved(codes) {
      const all = codes.join("\n"), c = el("button", { type: "button", class: "btn quiet small", onclick: () => copy(all, c) }, "Copy the codes");
      const go = el("button", { type: "button", class: "btn", onclick: () => done() }, "I've saved them");
      const title = el("h3", { tabindex: "-1" }, "Two-step sign-in is on. Save these recovery codes.");
      box.replaceChildren(title, el("p", {}, "If you lose your phone, one of these codes gets you in. Each works once, and they won't be shown again."), el("ul", { class: "codes" }, codes.map((x) => el("li", {}, el("code", {}, x)))), el("div", { class: "actions" }, go, c));
      title.focus();
    }
  }
  window.LydiaForms = { work, reveal, copy, twoStep };
})();
