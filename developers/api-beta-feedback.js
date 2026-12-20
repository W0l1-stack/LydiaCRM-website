"use strict";
(() => {
  const button = document.getElementById("beta-feedback-copy");
  const template = document.getElementById("beta-feedback-template");
  const status = document.getElementById("beta-feedback-state");
  if (!button || !template || !status || !navigator.clipboard?.writeText) return;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(template.textContent); status.textContent = "Template copied."; }
    catch { status.textContent = "Select and copy the template text."; }
  });
})();
