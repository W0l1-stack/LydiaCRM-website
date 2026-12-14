// Seeds one coherent service story on top of website/demo/seed.mjs, for marketing captures.
// LOCAL demo stack only. Everything goes through the real API except one backdated due date.
//
//   API_URL=http://127.0.0.1:3001/api/v1 DATABASE_URL=postgres://crm_user:crm_password_dev@127.0.0.1:5432/crm_db \
//   node seed-story.mjs
//
// Story: Olivia Hart books Bloom & Co. for her wedding (Sat 9 Jan 2027).
// enquiry -> quote (sent, accepted on WhatsApp) -> job with trial, wedding day and monthly facials
// -> 50% deposit invoice issued, transfer recorded and verified -> portal invitation -> help desk ticket
// -> automation run on quote acceptance. Plus a believable week of other jobs so Jobs, Schedule,
// My Day and Action Center are not empty.

import { execFileSync } from 'node:child_process';

const API = process.env.API_URL || 'http://127.0.0.1:3001/api/v1';
const DB = process.env.DATABASE_URL || 'postgres://crm_user:crm_password_dev@127.0.0.1:5432/crm_db';
if (!/127\.0\.0\.1|localhost/.test(API + DB)) throw new Error('refusing to seed a non-local stack');

const sql = (text) => execFileSync('psql', [DB, '-v', 'ON_ERROR_STOP=1', '-Atq'], { input: text, encoding: 'utf8' });
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
let TOKEN;
async function call(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(json).slice(0, 400)}`);
  return json.data;
}
const list = (d) => (Array.isArray(d) ? d : d?.items || d?.data || d?.members || []);
const local = (date, hm) => `${date}T${hm}:00-06:00`; // America/Chicago in winter (CST, UTC-6)
const log = (...a) => console.log('·', ...a);

TOKEN = (await call('POST', '/auth/login', { email: 'hannah@bloomandco.demo', password: 'DemoPass2026!' })).tokens.access_token;
const account = await call('GET', '/account');
const A = q(account.id);

// FROM=n resumes at step n after a partial run (steps 1-4 create the quote, job and visits).
const FROM = Number(process.env.FROM || 1);
if (FROM === 1 && list(await call('GET', '/quotes')).length) {
  console.log('Quotes already exist — story already seeded. Set FROM=<step> to resume a partial run.');
  process.exit(0);
}

await call('POST', '/account/onboarding/complete', {}); // demo workspace is past first-run setup
await call('PUT', '/modules/jobs', { enabled: true });
const team = list(await call('GET', '/team'));
const who = (first) => team.find((m) => m.name.startsWith(first)).id;
const OWNER = who('Hannah'), SOFIA = who('Sofia'), LIAM = who('Liam');

async function contact(name) {
  // First names are unique in the demo seed, so look people up by first name.
  const found = list(await call('GET', `/contacts?search=${encodeURIComponent(name)}`)).find((c) => c.name === name || c.name.startsWith(name + ' '));
  if (!found) throw new Error(`contact ${name} missing — run website/demo/seed.mjs first`);
  return found;
}
const bride = await contact('Olivia');

let jobId, home, autoId;
const setAuto = (on) => autoId && sql(`UPDATE automations SET is_active=${on} WHERE account_id=${A} AND id=${q(autoId)};`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (FROM <= 4) {
// 1. An automation that runs on quote acceptance using only built-in steps, so its run succeeds here.
const auto = {
  name: 'Quote accepted → tag client & book the trial',
  triggers: [{ type: 'quote_accepted', config: {} }],
  actions: [
    { type: 'add_tag', config: { tag: 'bridal-2026' } },
    { type: 'create_task', config: { title: 'Book the bridal trial for {{first_name}}', priority: 'high' } },
  ],
};
const created = await call('POST', '/automations', auto);
await call('PUT', `/automations/${created.id}`, { ...auto, is_active: true }).catch(() => {});
autoId = created.id;
setAuto(true);
log('automation', auto.name);

// 2. Where the work happens.
home = await call('POST', '/properties', {
  contact_id: bride.id, label: 'Hart family home', line1: '38 Willow Lane', line2: null,
  city: 'Austin', region: 'TX', postal_code: '78704', country: 'US', timezone: 'America/Chicago',
  access_notes: 'Gate code shared on the day. Park inside on the left; setup room is upstairs.',
});

// 3. The quote: sent, then accepted on WhatsApp with a 50% deposit.
const quote = await call('POST', '/quotes', {
  contact_id: bride.id, currency: 'USD', property_id: home.id, assigned_to: OWNER,
  notes: 'Wedding on Saturday 9 January. Trial before Christmas; monthly facials after the honeymoon.',
  line_items: [
    { description: 'Bridal trial session (makeup + hair, 90 min)', quantity: 1, unit_price_minor: 12000 },
    { description: 'Wedding-day bridal glam — bride', quantity: 1, unit_price_minor: 45000 },
    { description: 'Bridesmaid glam', quantity: 5, unit_price_minor: 9000 },
    { description: 'Post-wedding glow facial (monthly)', quantity: 4, unit_price_minor: 6500 },
    { description: 'Touch-up kit for the day', quantity: 1, unit_price_minor: 6000, optional: true },
  ],
});
await call('POST', `/quotes/${quote.id}/send`, {});
const accepted = await call('POST', `/quotes/${quote.id}/accept`, {
  method: 'whatsapp', note: 'Olivia approved on WhatsApp: "Perfect, let\'s do it 💛"', deposit_percent: 50,
});
jobId = accepted.job_id;
log('quote accepted -> job', jobId);
// The trigger is processed by the job queue. Wait for the bride's run, then pause the bridal automation
// while the non-bridal quotes below are accepted, so only her quote gets the bridal tag and task.
for (let i = 0; i < 30; i++) {
  if (list(await call('GET', `/automations/${autoId}/runs`)).length) break;
  await sleep(1000);
}
setAuto(false);

// 4. Visits on the bride's job: trial this week, the wedding morning, then four monthly facials.
const visits = (body) => call('POST', `/jobs/${jobId}/visits`, { property_id: home.id, confirm_clashes: true, ...body });
await visits({ starts_at: local('2026-12-17', '10:00'), ends_at: local('2026-12-17', '11:30'), assigned_to: SOFIA,
  visit_instructions: 'Trial look: soft glam, bring two lash options.' });
await visits({ starts_at: local('2027-01-09', '06:00'), ends_at: local('2027-01-09', '10:30'), assigned_to: SOFIA,
  additional_assignees: [LIAM], visit_instructions: 'Bride first, then 5 bridesmaids. Leave by 10:30 for the church.' });
await visits({ starts_at: local('2027-02-06', '11:00'), ends_at: local('2027-02-06', '12:00'), assigned_to: SOFIA,
  repeat: { every: 'month', count: 4 } });
log('visits scheduled');

} else {
  home = list(await call('GET', `/properties?contact_id=${bride.id}`))[0];
  jobId = list(await call('GET', '/jobs')).find((j) => j.contact_id === bride.id)?.id;
}

// 5. The deposit invoice drafted on acceptance: issue it, record the transfer, verify it.
const invoices = list(await call('GET', '/invoices')).filter((i) => i.contact_id === bride.id);
const deposit = invoices[0];
if (deposit && FROM <= 5) {
  if (deposit.status === 'draft') await call('POST', `/invoices/${deposit.id}/send`, { due_date: '2026-12-21' });
  const full = (await call('GET', `/invoices/${deposit.id}`)).invoice;
  const due = full.balance_due_minor;
  const pay = await call('POST', `/invoices/${deposit.id}/payments`, {
    amount_minor: due, currency: 'USD', method: 'bank_transfer', reference: 'ACH-48213',
    paid_on: '2026-12-12', note: 'Deposit by transfer, receipt on WhatsApp',
  });
  const payId = pay?.payment?.id || pay?.id || (await call('GET', `/invoices/${deposit.id}`)).payments.slice(-1)[0]?.id;
  if (payId) await call('POST', `/invoices/${deposit.id}/payments/${payId}/verify`);
  log('deposit invoice issued, paid and verified');
} else if (FROM <= 5) log('WARN: no deposit invoice was drafted on acceptance');

// 6. A believable week of other work so Jobs, Schedule, My Day and Action Center have content.
async function job(name, lines, visitList, { accept = true, sendOnly = false, validUntil } = {}) {
  const c = await contact(name);
  const qd = await call('POST', '/quotes', { contact_id: c.id, currency: 'USD', line_items: lines });
  await call('POST', `/quotes/${qd.id}/send`, validUntil ? { valid_until: validUntil } : {});
  if (sendOnly) return { contact: c, quote: qd };
  const acc = await call('POST', `/quotes/${qd.id}/accept`, { method: 'phone' });
  for (const v of visitList) await call('POST', `/jobs/${acc.job_id}/visits`, { confirm_clashes: true, ...v });
  return { contact: c, quote: qd, jobId: acc.job_id };
}
if (FROM <= 6) {
await job('Nina', [{ description: 'Knotless braids (mid-back)', quantity: 1, unit_price_minor: 8500 }],
  [{ starts_at: local('2026-12-14', '13:00'), ends_at: local('2026-12-14', '16:00'), assigned_to: OWNER }]);
await job('Kyle', [{ description: 'Signature facial', quantity: 1, unit_price_minor: 7500 }],
  [{ starts_at: local('2026-12-14', '16:30'), ends_at: local('2026-12-14', '17:30'), assigned_to: OWNER }]);
await job('Ava', [{ description: 'Lash fill', quantity: 1, unit_price_minor: 4500 }],
  [{ starts_at: local('2026-12-14', '12:00'), ends_at: local('2026-12-14', '13:00'), assigned_to: SOFIA,
     repeat: { every: '2weeks', count: 6 } }]);
await job('Rosa', [{ description: 'Gel manicure + pedicure', quantity: 1, unit_price_minor: 6000 }],
  [{ starts_at: local('2026-12-16', '14:00'), ends_at: local('2026-12-16', '15:30'), assigned_to: LIAM }]);
await job('Chloe', [{ description: 'Corporate headshot glam (team of 8)', quantity: 8, unit_price_minor: 3500 }], []);
await job('Lucy', [{ description: 'Skincare 6-week programme', quantity: 1, unit_price_minor: 42000 }], [],
  { sendOnly: true, validUntil: '2026-12-17' });
log('other jobs and quotes');
await sleep(8000); // let the queue process those acceptances while the bridal automation is paused
setAuto(true);
}

// 7. One overdue invoice for the Action Center (due date backdated in SQL, scoped to this account).
if (FROM <= 7) {
const late = await contact('Tina');
const lateInv = await call('POST', '/invoices', { contact_id: late.id, currency: 'USD',
  line_items: [{ description: 'Bridal party balance', quantity: 1, unit_price_minor: 30000 }] });
await call('POST', `/invoices/${lateInv.id}/send`, { due_date: '2026-12-31' });
sql(`UPDATE business_documents SET due_date = CURRENT_DATE - 6 WHERE account_id=${A} AND id=${q(lateInv.id)};`);
log('overdue invoice');
}

// 8. Help desk: the bride's reschedule request and one urgent aftercare question.
if (FROM <= 8) {
await call('POST', '/tickets', { contact_id: bride.id, subject: 'Can we move the trial to Saturday morning?', priority: 'normal' });
await call('POST', '/tickets', { contact_id: (await contact('Megan')).id,
  subject: 'Skin feels tight after Saturday\'s peel — what should I use?', priority: 'high' });
log('tickets');
}

// 9. Portal invitation for the bride. Locally this is refused (no email/WhatsApp provider is connected),
// which is the honest result; staff can still copy her portal link from her contact record.
if (FROM <= 9) try {
  const ep = `/contacts/${bride.id}/portal/invitations`;
  const preview = await call('GET', ep);
  await call('POST', ep, { channel: 'email', recipient: bride.email, body: preview.body, consent: true });
  log('portal invitation queued');
} catch (e) { log('WARN portal invitation:', e.message.slice(0, 160)); }

// 10. Business Brain: the studio's facts entered by hand (the usual path is a website scan, which
// needs a real site), then approved so the AI can use them.
if (FROM <= 10) {
  const facts = [
    ['services', 'Bridal glam', 'Wedding-day makeup and hair for the bride, at the studio or on location in Austin. Includes lashes and a touch-up kit option.'],
    ['services', 'Bridal trial', '90-minute trial of the wedding look, booked 2–4 weeks before the day.'],
    ['services', 'Facials', 'Signature facial (60 min) and the post-wedding glow facial, available as a monthly programme.'],
    ['services', 'Braids and lashes', 'Knotless braids, lash sets and fortnightly lash fills.'],
    ['pricing', 'Bridal prices', 'Bridal trial $120. Bride wedding-day glam $450. Bridesmaid glam $90 each. Glow facial $65.'],
    ['pricing', 'Deposits', 'Bridal bookings are confirmed with a 50% deposit; the balance is due on the day.'],
    ['hours', 'Opening hours', 'Monday–Saturday 9:00–18:00, closed Sunday. Wedding mornings from 5:00 by arrangement.'],
    ['policies', 'Rescheduling', 'Appointments can be moved free of charge up to 48 hours before. Bridal deposits move with the booking.'],
    ['contact', 'Studio', 'Bloom & Co. Beauty Studio, 214 Market Street, Austin, TX 78701. Call or WhatsApp +1 512 555 0142.'],
    ['voice', 'How we talk', 'Warm, short and personal. Use the client\'s first name, confirm details clearly, never pushy.'],
  ];
  for (const [section, title, content] of facts) {
    const it = await call('POST', '/brain/items', { section, title, content });
    if (it?.id) await call('POST', `/brain/items/${it.id}/approve`).catch(() => {});
  }
  log('business brain facts');
}

// 11. Demo customer-portal sign-in for the bride. Customers normally sign in with a code sent by email or
// WhatsApp, which cannot be delivered on a local stack. This inserts one 30-day portal session the same
// way the app stores it (sha256 of the token, scoped to account and contact) and writes the raw token to
// portal-demo-token.txt beside this script, for the capture browser's cookie. LOCAL demo data only.
if (FROM <= 11) {
  const { randomBytes, createHash } = await import('node:crypto');
  const { writeFileSync } = await import('node:fs');
  const token = randomBytes(32).toString('hex');
  const hash = createHash('sha256').update(token).digest('hex');
  sql(`INSERT INTO portal_sessions (account_id, contact_id, token_hash, device_label, expires_at)
       VALUES (${A}, ${q(bride.id)}, ${q(hash)}, 'Demo capture browser', NOW() + INTERVAL '30 days');`);
  writeFileSync(new URL('./portal-demo-token.txt', import.meta.url), JSON.stringify({ accountId: account.id, token }));
  log('demo portal session for', bride.name);
}

// 12. Polish so the newer screens have real content: a proper title on the bride's job (jobs take their
// title from the first quote line), two unassigned visits for Dispatch, and a finished visit completed
// with notes so there is work ready to invoice.
if (FROM <= 12) {
  const jobs = list(await call('GET', '/jobs'));
  const byNum = (n) => jobs.find((j) => j.number === n);
  const j1 = (await call('GET', `/jobs/${byNum('J-0001').id}`)).job;
  await call('PUT', `/jobs/${j1.id}`, { contact_id: j1.contact_id, property_id: j1.property_id,
    title: "Olivia's wedding: trial, wedding morning and glow facials", job_type: j1.job_type, instructions: j1.instructions,
    assigned_to: j1.assigned_to, currency: j1.currency, line_items: j1.line_items });
  for (const [n, d, a, b] of [['J-0006', '2026-12-17', '09:00', '12:00'], ['J-0002', '2026-12-18', '15:00', '16:00']]) {
    await call('POST', `/jobs/${byNum(n).id}/visits`, { starts_at: local(d, a), ends_at: local(d, b), confirm_clashes: true });
  }
  // A visit created without a person defaults to whoever books it. Dispatch lists visits whose main person
  // is missing, so clear it on these two (SQL, scoped to this account and these two visits).
  sql(`UPDATE appointments a SET assigned_to = NULL FROM service_jobs j
       WHERE j.id = a.job_id AND j.account_id = a.account_id AND a.account_id = ${A}
         AND ((j.number = 'J-0006' AND a.starts_at::date = '2026-12-17') OR (j.number = 'J-0002' AND a.starts_at::date = '2026-12-18'));`);
  // Bill Rosa's job per completed visit, then complete Saturday's visit: it appears in Ready to invoice.
  await call('PUT', `/jobs/${byNum('J-0005').id}/billing`, { items: [{ kind: 'per_visit', label: 'Each completed visit', trigger: 'on_visit_completed', amount_minor: 6000 }] });
  const done = await call('POST', `/jobs/${byNum('J-0005').id}/visits`, { starts_at: local('2026-12-12', '14:00'), ends_at: local('2026-12-12', '15:30'),
    assigned_to: LIAM, confirm_clashes: true });
  await call('POST', `/visits/${done.visits[0].id}/complete`, { notes: 'Gel mani + pedi done. Client happy with the colour.', photo_upload_ids: [] });
  log('job title, unassigned visits, completed visit');
}

console.log('Story seeded.');
