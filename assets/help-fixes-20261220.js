/* Help Centre v2. Preserve the guide library; keep specific recovery steps separate. */
const recordedFixes = [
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

export const fixCategories = [
  [
    "billing",
    "Billing & payments",
    "Payers, invoices, billing holds and payment status."
  ],
  [
    "jobs",
    "Jobs & visits",
    "Visit scheduling, offline confirmations and service reports."
  ],
  [
    "customers",
    "Customers & inbox",
    "Portal access, quotes and missing conversations."
  ],
  [
    "workflows",
    "Automations, forms & campaigns",
    "Triggers, submissions, campaign results and requests."
  ],
  [
    "workspace",
    "Workspace & data",
    "Permissions, contact imports and business knowledge."
  ]
];
const recordedCategory = {"confirm-invoice-payer":"billing","service-report-not-issued":"jobs","my-automation-didnt-run":"workflows"};
export const fixes = [
  ...recordedFixes.map(fix => ({ ...fix, category: recordedCategory[fix.id] })),
  ...[
  {
    "category": "billing",
    "id": "invoice-draft-timed-out",
    "title": "I clicked Generate drafts, but nothing appeared",
    "short": "I clicked Generate drafts, but nothing appeared",
    "keywords": "timeout timed out duplicate draft retry generate drafts",
    "guide": "review-and-send-an-invoice",
    "role": "Billing staff who can view and prepare invoices for the job’s branch.",
    "where": "Payments → Invoices; then Ready to invoice.",
    "steps": [
      [
        "Look for the existing draft",
        "Search **Payments → Invoices** by payer or reference. Check the work, site and amount; a draft may exist even if the browser never showed confirmation."
      ],
      [
        "Check the work before trying again",
        "Return to **Ready to invoice**. If the work is missing, check whether it moved into a draft or has a **Billing exceptions** entry."
      ],
      [
        "Keep one draft",
        "Open the match if it exists. If the outcome is still uncertain, ask an authorized billing user to check before generating another draft."
      ]
    ],
    "outcome": "One matching draft exists, or the office confirms the work has not been invoiced.",
    "support": "Share the job reference, approximate time and exact message. Leave out payment details."
  },
  {
    "category": "billing",
    "id": "work-missing-from-ready-to-invoice",
    "title": "Completed work is missing from Ready to invoice",
    "short": "Completed work is missing from Ready to invoice",
    "keywords": "missing not ready disappeared held billing exceptions completed work prerequisite",
    "guide": "review-and-send-an-invoice",
    "role": "Billing staff who can view this job and its branch.",
    "where": "Payments → Ready to invoice → Billing exceptions.",
    "steps": [
      [
        "Check the same work and site",
        "Confirm the workspace, payer, service site and completed visit. Check whether a filter is hiding it."
      ],
      [
        "Read the reason",
        "In **Billing exceptions**, find the row for the exact work. If required, the report for that site must be issued, not just previewed."
      ],
      [
        "Resolve the requirement",
        "Ask the person responsible for the missing record or approval to resolve it. Check the queue again before creating a draft."
      ]
    ],
    "outcome": "The work appears under the correct payer and currency with no blocking exception.",
    "support": "Share the job or visit reference and the exact reason from Billing exceptions."
  },
  {
    "category": "billing",
    "id": "issued-invoice-not-delivered",
    "title": "I issued an invoice, but the customer didn’t get it",
    "short": "I issued an invoice, but the customer didn’t get it",
    "keywords": "not received not sent delivered issued share portal link email",
    "guide": "review-and-send-an-invoice",
    "role": "Staff permitted to issue and share invoices in this branch.",
    "where": "Payments → Invoices → open the invoice.",
    "steps": [
      [
        "Confirm the status",
        "A **Draft** is not final. **Issue invoice** finalizes the document but does not deliver it."
      ],
      [
        "Open the separate share action",
        "Where available, choose **Share invoice and portal link**. Check the bill-to recipient, channel and consent before sending."
      ],
      [
        "Check before sharing again",
        "If someone already shared it, review the delivery evidence available to your team. An unknown outcome is not a reason to send twice."
      ]
    ],
    "outcome": "The invoice is issued and the share outcome is confirmed or clearly recorded as unconfirmed.",
    "support": "Share the invoice reference and channel, not private recipient details or a portal link."
  },
  {
    "category": "billing",
    "id": "payment-not-confirmed",
    "title": "The customer says they paid, but it still shows pending",
    "short": "The customer says they paid, but it still shows pending",
    "keywords": "awaiting payment paid pending status payout ledger reconcile charged",
    "guide": "check-payments-and-invoice-ledger",
    "role": "Billing staff who can see payment requests and the invoice ledger.",
    "where": "Payments → Get paid; Payments → Invoices → Payments.",
    "steps": [
      [
        "Refresh the payment request",
        "Use **Refresh statuses** in **Payments → Get paid**. A payment link by itself is not proof of receipt."
      ],
      [
        "Compare with the invoice ledger",
        "Check the invoice, amount, currency and reference against the actual payment evidence."
      ],
      [
        "Don’t collect or record twice",
        "Ask authorized billing staff to reconcile conflicting evidence. Only use **Record a payment** for money actually received and not already recorded."
      ]
    ],
    "outcome": "The ledger matches verified evidence, or the pending payment is escalated without a second charge.",
    "support": "Share the invoice reference, provider status and redacted transaction reference. Never send full card details."
  },
  {
    "category": "jobs",
    "id": "offline-visit-not-synced",
    "title": "My completed visit is still saved offline",
    "short": "My completed visit is still saved offline",
    "keywords": "no internet saved sync offline confirmation lost signal upload unconfirmed",
    "guide": "schedule-and-complete-a-visit",
    "role": "The assigned worker, using the phone that stored the confirmation.",
    "where": "My day → Review saved confirmation.",
    "steps": [
      [
        "Use the same phone",
        "Reconnect on the device that saved the visit. The saved confirmation does not automatically move to another device."
      ],
      [
        "Review and sync",
        "Open **My day → Review saved confirmation**, review the visit and evidence, and select **Sync saved visit**."
      ],
      [
        "Wait for server confirmation",
        "Check that the original visit is marked complete before reporting completion. Don’t create a second visit if the original sync is still pending."
      ]
    ],
    "outcome": "The original visit is confirmed complete and its saved confirmation is no longer waiting.",
    "support": "Share the visit reference, device type and exact sync status. Keep the saved record in place."
  },
  {
    "category": "jobs",
    "id": "visit-scheduling-clash",
    "title": "Lydia says the visit clashes with another booking",
    "short": "Lydia says the visit clashes with another booking",
    "keywords": "schedule conflict overlapping booking unavailable worker double booking",
    "guide": "schedule-and-complete-a-visit",
    "role": "Office staff or dispatchers permitted to schedule the job’s visits.",
    "where": "Jobs → open the job → Schedule a visit.",
    "steps": [
      [
        "Check the intended visit",
        "Confirm the job, site, assigned worker and proposed time. Open the existing visit from the job when moving it."
      ],
      [
        "Resolve the clash",
        "Review the conflict and confirm a suitable new time or assignment before saving."
      ],
      [
        "Verify the saved visit",
        "Open the original job and confirm there is one intended visit at the correct time. Check Calendar before notifying the customer."
      ]
    ],
    "outcome": "The visit is saved once with the expected time and assignment.",
    "support": "Share the job or visit reference and the time windows with their time zone."
  },
  {
    "category": "jobs",
    "id": "visit-missing-from-calendar",
    "title": "A visit I know about is missing from Calendar",
    "short": "A visit I know about is missing from Calendar",
    "keywords": "missing appointment schedule diary booking wrong date timezone filters hidden",
    "guide": "calendar-booking-and-rebooking",
    "role": "Staff permitted to view Calendar and the relevant job.",
    "where": "Calendar; then open the original job if needed.",
    "steps": [
      [
        "Clear Calendar filters",
        "Check workspace, date, owner, appointment status and type. Use **Clear filters**, then search by customer or job."
      ],
      [
        "Check the original job",
        "Confirm the visit is saved for the date and time you expected."
      ],
      [
        "Check connected calendars separately",
        "Verify what Lydia shows first. Review the available sync result before assuming an update reached another calendar."
      ]
    ],
    "outcome": "The saved appointment matches the correct job, date, time and workspace.",
    "support": "Share the visit reference, expected time zone and which calendar is missing it."
  },
  {
    "category": "customers",
    "id": "portal-code-not-arriving",
    "title": "The customer hasn’t received a portal sign-in code",
    "short": "The customer hasn’t received a portal sign-in code",
    "keywords": "otp one time verification email login code text not received",
    "guide": "use-the-customer-portal",
    "role": "The customer can retry with the right details; the service provider can verify the customer record.",
    "where": "Customer portal → Send me a code.",
    "steps": [
      [
        "Use the correct portal link",
        "Open the link supplied by the service provider, not another business’s portal."
      ],
      [
        "Confirm the contact method",
        "Use the email address or number the business already has on file. Ask the provider to verify it securely if it is unclear."
      ],
      [
        "Don’t keep requesting codes",
        "If it still doesn’t arrive, ask the provider to verify the sign-in issue and the contact record."
      ]
    ],
    "outcome": "The customer signs in to the correct portal, or the provider has enough information to investigate.",
    "support": "Share the time and masked contact method. Never share the code."
  },
  {
    "category": "customers",
    "id": "report-missing-from-customer-portal",
    "title": "The customer can’t see a service report in the portal",
    "short": "The customer can’t see a service report in the portal",
    "keywords": "report not visible download missing pdf wrong site authorized recipient preview",
    "guide": "use-the-customer-portal",
    "role": "Office staff can check the visit and recipient. The authorized customer should check access in their portal.",
    "where": "Completed visit → Service report; customer portal → Service reports.",
    "steps": [
      [
        "Confirm the exact visit",
        "Open the completed visit for the site. Check which report was issued; a preview is private."
      ],
      [
        "Confirm the authorized contact",
        "Check **Recipient for this site**. Being a contact for the company or another site does not automatically grant access."
      ],
      [
        "Verify in the right portal account",
        "Ask the authorized customer to sign in with the contact method on file and check **Service reports**."
      ]
    ],
    "outcome": "The intended customer sees the issued report for that site and visit.",
    "support": "Share job and visit references and the visible status. Don’t attach the report."
  },
  {
    "category": "customers",
    "id": "issued-quote-customer-cannot-find",
    "title": "The customer never received the quote I issued",
    "short": "The customer never received the quote I issued",
    "keywords": "proposal estimate not delivered issued quote approved share customer",
    "guide": "manage-deals-and-quotes",
    "role": "Staff permitted to issue and share quotes.",
    "where": "Quotes → open the intended quote.",
    "steps": [
      [
        "Check the quote status",
        "Confirm the customer, service site and status. Issuing assigns a quote number but does not notify the customer."
      ],
      [
        "Share through the approved channel",
        "Verify the customer’s destination and share using your team’s approved method if it hasn’t already been sent."
      ],
      [
        "Keep approval separate",
        "Record approval only when the customer actually confirmed and your team has the necessary evidence."
      ]
    ],
    "outcome": "The intended quote was shared to the right customer without wrongly recording approval.",
    "support": "Share the quote reference and channel, not private customer contact details."
  },
  {
    "category": "customers",
    "id": "conversation-missing-from-inbox",
    "title": "I can’t find a customer’s conversation",
    "short": "I can’t find a customer’s conversation",
    "keywords": "inbox thread missing message not found unread whatsapp email filters",
    "guide": "find-a-customer-or-conversation",
    "role": "Staff who can see the customer’s conversations.",
    "where": "Customers → Conversations.",
    "steps": [
      [
        "Check the workspace",
        "Confirm that you are in the business and branch that handled the conversation."
      ],
      [
        "Search without hiding results",
        "Use **Search inbox** and clear **Unread only** or channel filters that might hide the thread. Check the existing customer record."
      ],
      [
        "Confirm who would get a reply",
        "Open the matching thread and check the recipient and channel. An internal note is not a customer message."
      ]
    ],
    "outcome": "You find the original conversation and can identify the correct channel.",
    "support": "Share the time, channel and masked customer reference. Leave out the thread’s contents."
  },
  {
    "category": "workflows",
    "id": "cannot-find-form-submission",
    "title": "A customer submitted a form, but I can’t find it",
    "short": "A customer submitted a form, but I can’t find it",
    "keywords": "public form submit missing no response entries link embed",
    "guide": "publish-a-form-and-review-submissions",
    "role": "Staff permitted to view the form and its submissions.",
    "where": "Engage → Forms → select the form → Submissions.",
    "steps": [
      [
        "Verify the form the customer used",
        "Open **Engage → Forms** and check the intended form. Use **Open public form** to check the shared or embedded form."
      ],
      [
        "Look in Submissions",
        "Open **Submissions** on that form and search by answer, name or email as permitted."
      ],
      [
        "Keep the outcomes separate",
        "Open the matching submission. A saved answer does not mean an office review or visit booking occurred."
      ]
    ],
    "outcome": "You find the saved submission or identify the link and time that need checking.",
    "support": "Share the form name, approximate submission time and exact error. Remove private answers."
  },
  {
    "category": "workflows",
    "id": "campaign-processed-not-delivered",
    "title": "My campaign says Processed. Was it delivered?",
    "short": "My campaign says Processed. Was it delivered?",
    "keywords": "delivery campaign sent not received processed failed audience report template WhatsApp",
    "guide": "build-and-review-a-campaign",
    "role": "Campaign staff who can view reports; use desktop to edit or send.",
    "where": "Engage → Campaigns → open the campaign → Report.",
    "steps": [
      [
        "Open the report",
        "Check the exact campaign. **Processed** means Lydia finished processing; it doesn’t mean each recipient got the message."
      ],
      [
        "Read the outcomes, not the audience estimate",
        "Check the reported delivery results. Opt-outs and delivery rules are checked before queueing."
      ],
      [
        "Check before resending",
        "Review the available report and provider evidence before retrying. Don’t resend to everyone because one result is unclear."
      ]
    ],
    "outcome": "You can distinguish confirmed deliveries from failures or unconfirmed results.",
    "support": "Share the campaign reference, channel and status shown, without the recipient list."
  },
  {
    "category": "workflows",
    "id": "request-is-not-a-booked-visit",
    "title": "A request is in LydiaCRM, but there’s no visit on the schedule",
    "short": "A request is in LydiaCRM, but there’s no visit on the schedule",
    "keywords": "request not booked form intake scheduling calendar confirmed",
    "guide": "take-a-request-and-plan-the-work",
    "role": "Office or dispatch staff who can review and schedule the request.",
    "where": "Work → Intake → Requests; then check the job or schedule.",
    "steps": [
      [
        "Review the original request",
        "Confirm the job to be done, the customer and the service site. A request is not a confirmed booking."
      ],
      [
        "Check for an existing visit",
        "Look in the related job, Dispatch or Calendar before scheduling again. If the item is a follow-up question, also check its relevant ticket or task."
      ],
      [
        "Schedule once the details are confirmed",
        "Use your team’s scheduling process and verify the saved visit before confirming a date to the customer."
      ]
    ],
    "outcome": "The request reflects what happened and there is one confirmed visit if scheduling was needed.",
    "support": "Share the request reference and any matching job or visit reference."
  },
  {
    "category": "workspace",
    "id": "button-or-section-missing",
    "title": "A button or section isn’t showing for my team",
    "short": "A button or section isn’t showing for my team",
    "keywords": "disappeared missing action page permissions role denied branch module sidebar mobile access",
    "guide": "workspace-settings-and-permissions",
    "role": "Any affected teammate can check their view. An authorized administrator can change access.",
    "where": "Settings → Team → Roles & access; Settings → Modules.",
    "steps": [
      [
        "Check workspace and device",
        "Confirm the workspace and branch and clear filters. If you are on a phone, check desktop for an action that may only be available there."
      ],
      [
        "Ask an administrator to review access",
        "Check **Roles & access** and whether the relevant **Module** is enabled. Grant only the access needed."
      ],
      [
        "Reopen the original screen",
        "Check the action in the intended workspace under the affected person’s account. Don’t borrow credentials."
      ]
    ],
    "outcome": "The user can perform the action with the proper access, or understands why it is unavailable.",
    "support": "Share the page name, role, device and exact warning. Never send passwords."
  },
  {
    "category": "workspace",
    "id": "contact-import-duplicate-match",
    "title": "My contact import flagged duplicates",
    "short": "My contact import flagged duplicates",
    "keywords": "csv excel duplicate match import collision identity uncertain",
    "guide": "import-export-and-reviewed-history",
    "role": "Staff with permission to import contacts and review the directory.",
    "where": "Customers → People → Import.",
    "steps": [
      [
        "Review the records",
        "Compare the proposed match to the existing customer. Don’t change names or remove evidence to force a match."
      ],
      [
        "Keep uncertain rows for review",
        "Check the field mappings before confirming. Verify unclear identities with the record owner rather than creating a second customer."
      ],
      [
        "Check Import history",
        "Where available, check which rows were accepted and which need action before attempting another import."
      ]
    ],
    "outcome": "You know what imported and what still needs review without splitting a customer’s history.",
    "support": "Share the batch reference and redacted row numbers, not the spreadsheet."
  },
  {
    "category": "workspace",
    "id": "lydia-suggested-wrong-business-information",
    "title": "Lydia suggested outdated prices or business information",
    "short": "Lydia suggested outdated prices or business information",
    "keywords": "ai assistant wrong answer knowledge incorrect policy stale business brain conflicting price",
    "guide": "business-brain-and-ai-work",
    "role": "Managers permitted to maintain business knowledge; staff can flag a suggestion for review.",
    "where": "Lydia AI → Business Brain; Lydia AI → AI Work.",
    "steps": [
      [
        "Check the source fact",
        "Use **Search knowledge** in **Business Brain**. Compare the service, price or policy against a verified business source."
      ],
      [
        "Correct stale or conflicting details",
        "If you used a website scan, approve only proposals that match the business’s current terms."
      ],
      [
        "Review the specific suggestion separately",
        "Read the underlying record in **AI Work** before choosing **Accept**, **Dismiss** or **Mark resolved**. A suggestion is not a completed action."
      ]
    ],
    "outcome": "Approved knowledge matches the business, and the questionable suggestion has been reviewed.",
    "support": "Share the question, the expected fact and a non-private reference to its source."
  }
]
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
