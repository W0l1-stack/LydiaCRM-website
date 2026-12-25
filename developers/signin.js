// Signing in and creating an account.
"use strict";
(() => {
  const A = window.LydiaAccount, F = window.LydiaForms; if (!A) return;
  const $ = (s) => document.querySelector(s), { el } = A;
  const go = () => location.replace(A.next()), carry = location.search.match(/[?&]next=[^&]*/)?.[0].slice(1);
  if (carry) document.querySelectorAll("a[data-carry]").forEach((a) => { a.href = a.getAttribute("href") + "?" + carry; });

  const form = $("#signin-form") || $("#signup-form"), code = $("#code-form"), setup = $("#setup-step"), first = $("#first-step");
  const show = (part, title) => { [first, code, setup].forEach((p) => { if (p) p.hidden = p !== part; }); if (title) { $("h1").textContent = title; $("h1").focus(); } };
  // Remembering is a choice of this sign-in. The server keeps to it.
  const stay = () => (form.elements.stay && !form.elements.stay.checked ? "?stay=0" : "");
  let challenge = "";

  async function answered(data) {
    if (!data.mfa) { A.take(data); go(); return; }
    challenge = data.mfa.challenge;
    if (data.mfa.step === "setup") {
      show(setup, "Your workspace asks for two-step sign-in");
      F.twoStep($("#setup-box"), {
        begin: () => A.send("POST", "/auth/mfa/setup", { challenge }),
        finish: async (c) => { const on = await A.send("POST", "/auth/mfa/enable" + stay(), { challenge, code: c }, { cookie: true }); A.take(on.auth); return on; },
        done: go,
      });
      return;
    }
    show(code, "Enter your code"); code.reset(); code.elements.code.focus();
  }

  if (form.id === "signin-form") F.work(form, async ({ email, password }) => {
    try { await answered(await A.send("POST", "/auth/login" + stay(), { email, password }, { cookie: true })); }
    finally { form.elements.password.value = ""; }
  });
  else F.work(form, async ({ name, account_name, email, password }) => {
    try { await answered(await A.send("POST", "/auth/register", { name, account_name, email, password }, { cookie: true })); form.reset(); }
    catch (err) {
      if (err.code === "email_taken") err.node = el("span", {}, "This email already has a LydiaCRM account. ", el("a", { href: "signin.html" + (carry ? "?" + carry : "") }, "Sign in with it"), " instead.");
      throw err;
    }
  });
  if (code) {
    F.work(code, async ({ code: typed }) => {
      try { A.take(await A.send("POST", "/auth/mfa/verify" + stay(), { challenge, code: typed.trim() }, { cookie: true })); go(); }
      catch (err) { code.elements.code.value = ""; if (err.code === "mfa_challenge") { show(first, "Sign in"); form.querySelector(".form-error").textContent = err.message; return; } throw err; }
    });
    // Six digits need no button.
    code.elements.code.addEventListener("input", (e) => { if (/^\d{6}$/.test(e.target.value.trim())) code.requestSubmit(); });
    $("#code-back").addEventListener("click", () => { challenge = ""; show(first, "Sign in"); form.elements.email.focus(); });
  }
  F.reveal(document);
  // Already signed in: there is nothing to do here.
  let known = null; try { known = localStorage.getItem("lydia-developers"); } catch { /* storage is off */ }
  if (known) A.ask().then((s) => { if (s?.signed_in) go(); }).catch(() => {});
})();
