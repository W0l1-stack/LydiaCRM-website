/* Help Centre v2. Preserve the guide library; keep specific recovery steps separate. */
export const fixes = [
  {
    id: "confirm-invoice-payer", title: "Confirm invoice payer", short: "Confirm invoice payer",
    question: "Who should pay for this job?",
    keywords: "wrong customer bill to billing contacts payer unconfirmed payer missing confirm payer wrong company recipient who should I charge can't invoice generate draft",
    guide: "review-and-send-an-invoice",
    steps: [
      ["Ready to invoice", "In **Payments → Ready to invoice**, find the completed work. If it is missing, open **Billing exceptions** and read the reason before doing anything else."],
      ["Review selection", "Select eligible work for the named payer and currency, then choose **Review selection**. Match the job, site, bill-to record, currency and total. The on-site contact and invoice payer can be different."],
      ["Generate drafts → Open draft invoice", "If the payer or billing scope is wrong, stop before generating anything and ask an authorized billing user to confirm the source record. When the selection is correct, create the draft once and choose **Open draft invoice**. If the result timed out, look for the existing draft before trying again."]
    ],
    role: "Office or billing staff permitted to prepare invoices in the relevant workspace and branch.",
    where: "Payments → Ready to invoice; use Billing exceptions for held work.",
    outcome: "The draft names the correct bill-to customer, covers the correct site and work, and is still unsent.",
    support: "Share the redacted job or draft reference, exact hold text, and expected payer role. Do not send duplicate invoices or expose customer or payment details."
  },
  {
    id: "service-report-not-issued", title: "Service report not issued", short: "Service report not issued",
    question: "Why is the report holding up the invoice?",
    keywords: "invoice stuck missing report evidence report not sent not issued partial report PDF customer cannot see report report pending why can't I send invoice billing exception",
    guide: "issue-a-service-report",
    steps: [
      ["Service report → Recipient for this site", "Open the exact completed visit and choose **Service report**. Check the service site and **Recipient for this site**. A company contact at a different site is not automatically eligible."],
      ["Open exact preview PDF", "Choose **Preview customer copy**, then **Open exact preview PDF**. Check the site, recipient, date and selected evidence. A preview is not an issued report."],
      ["Issue reviewed PDF", "If you have permission and the recipient and PDF are correct, select **I reviewed this exact PDF**, then **Issue reviewed PDF**. Re-check the exact visit or the related billing exception. Issuing authorizes that version in the portal; it does not send a separate message."]
    ],
    role: "Staff permitted to review the visit and issue its report. Ask a workspace administrator if the required action is unavailable.",
    where: "Completed visit → Service report; the matching hold may also appear under Payments → Ready to invoice.",
    outcome: "The reviewed version is issued for the correct visit and site. A preview or another site's report does not clear this requirement.",
    support: "Share the redacted job and visit references, site context, and the exact status or hold. Do not attach a customer PDF to an unsecured support message."
  },
  {
    id: "my-automation-didnt-run", title: "My automation didn’t run", short: "My automation didn’t run",
    question: "Why did a workflow or message not run?",
    keywords: "no executions trigger not fired not starting didn't run did not run didn't trigger won't run webhook not firing message not delivered stopped failed skipped automation",
    guide: "understand-an-automation-run",
    steps: [
      ["Engage → Automations → published workflow", "Open the workflow in the correct workspace. On desktop, confirm the intended version is published rather than only saved as a draft, then compare its trigger and conditions with the original event."],
      ["Executions", "Open **Executions** and look near the event time. If you cannot find a run, check the workflow, filters and event source before concluding that Lydia received the trigger."],
      ["Input and output", "If a run exists, open its first relevant step, inspect **Input and output**, and compare **Configured mappings**. For a message or other external action, confirm the received/delivered outcome before retrying."]
    ],
    role: "A user permitted to view the workflow or its executions; an automation editor can review the trigger and mappings.",
    where: "Engage → Automations → select the workflow → Executions.",
    outcome: "You can tell whether a run was recorded, which step stopped, and whether its external outcome is confirmed or still unknown.",
    support: "Share the redacted workflow or run reference, event time and timezone, and first affected step. Do not share keys, payload secrets or private customer data."
  }
];

const ignored = new Set("a am an and are as at be can cant could do does for from had has have how i im in is it me my of on or our please the to was were what when where which who why will with would you your".split(" "));
export function searchWords(value) {
  return value.toLowerCase().normalize("NFKD").replace(/\p{Diacritic}/gu, "").replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(/\s+/).filter(Boolean);
}
const groups = [
  ["bill","billing","invoice","invoicing","charge","payer","pay"],
  ["automation","automations","workflow","workflows","trigger","triggers","execution","executions"],
  ["didnt","dont","not","no","missing","failed","wont","never"],
  ["run","ran","running","fire","firing","started","start","trigger","triggered","stopped"],
  ["report","reports","pdf","evidence"],
  ["issued","issue","issuing","sent","ready"]
];
export function helpScore(query, fields) {
  const words = searchWords(query);
  if (!words.length) return 0;
  const label = searchWords(fields[0] || "").join(" ");
  const body = [...new Set(searchWords(fields.join(" ")))];
  const useful = words.filter(w => !ignored.has(w));
  const terms = useful.length ? useful : words;
  const phrase = words.join(" ");
  let direct = 0, related = 0;
  for (const term of terms) {
    if (body.some(w => w === term || (term.length >= 4 && w.startsWith(term)))) { direct++; continue; }
    if (groups.some(g => g.includes(term) && g.some(w => body.includes(w)))) related++;
  }
  if (label.includes(phrase)) return 70 + direct * 5;
  if (terms.length === 1) return direct ? 30 : related ? 10 : 0;
  const hits = direct + related;
  if (!direct || hits < Math.max(2, Math.ceil(terms.length * .66))) return 0;
  return direct * 6 + related * 2 + (hits === terms.length ? 9 : 0) + terms.filter(w => label.split(" ").includes(w)).length * 5;
}
