# Bloom & Co. demo story — seed and captures

One coherent customer story in the **latest** LydiaCRM app (CRM `main` at df49c1d4, 14 Dec 2026), for the
homepage and the narrated tour. Runs against a LOCAL stack only (the scripts refuse non-local URLs).

## Cast and setting

Bloom & Co. Beauty Studio, Austin, Texas. Owner Hannah Reed; stylists Sofia Martinez and Liam Carter.
Clients use an international cast and fictional `+1 512 555 01xx` numbers. No Nigerian names or places.

## Story

Olivia Hart books Bloom & Co. for her wedding on Saturday 9 January 2027:

1. She asks about the bridal package in the shared inbox and whether she can pay in two parts.
2. Quote Q-0001 ($1,280) is sent and approved on WhatsApp with a 50% deposit.
3. Job J-0001 at her home: trial (Sofia, Thu 17 Dec), wedding morning (Sofia + Liam), four monthly facials.
4. Deposit invoice INV-0001 ($640) issued, bank transfer recorded and verified.
5. The automation "Quote accepted → tag client & book the trial" runs once, for her.
6. Help desk ticket: "Can we move the trial to Saturday morning?"
7. From her customer portal she requests extra work (her mum's makeup on the morning), which lands in
   Work › Intake › Requests.
8. Business Brain holds the studio's services, prices, hours, policies and voice, all approved.

Around it: today's visits, two unassigned visits for Dispatch, a completed visit ready to invoice,
a quote expiring Thursday, an overdue invoice and an aftercare ticket.

## Files

- `seed-base.mjs` — the CRM repo's `website/demo/seed.mjs` with a neutral cast and Austin setting.
- `seed-story.mjs` — the story above (steps 1–12; `FROM=<n>` resumes a partial run).
- `portal-request.cjs` — the bride's request, submitted through the real portal form.
- `same-origin-proxy.cjs` — serves app and API on one origin, also over TLS on 8443 (needs a local
  self-signed certificate `demo-tls.crt/.key` for `lydiacrm.duckdns.org`, not committed).
- `capture-story.cjs` — desktop 1440×900@2x, phone 390×844@3x and the customer portal, in Austin time,
  plus `scan-report.json` (leaks and weak states per screen).
- `rebuild.sh` — fresh database → API → base seed → story seed → portal request.

Staff sign-in and the portal only accept the app's own origin, so the capture browser maps
`lydiacrm.duckdns.org` to the local proxy (`--host-resolver-rules`) and never contacts the real site.

## Known limits (honest states, not hidden)

- Portal **invitation** can't be sent locally (no email/WhatsApp provider). The demo portal sign-in is a
  30-day session inserted for the bride in the local database; sign-in codes are not delivered locally.
- Inbox: "No email provider connected" under the composer — crop it. A transient "AI is not set up yet"
  notice (no AI key locally) is hidden in captures.
- Executions shows the run ID — crop it.
- Calendar shows "Not configured" (Google Calendar) — not used.
- AI Work's top card reads "Nothing needs you today"; use Business Brain and the dashboard AI card.
- Companies is empty (not part of the story).

These scripts belong in the CRM repo's `website/demo/` and `website/capture/` once approved.
