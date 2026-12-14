// Seeds a believable small-business workspace for marketing captures.
//
// Usage (against a LOCAL dev stack only — never production):
//   API_URL=http://localhost:3001/api/v1 \
//   DATABASE_URL=postgres://crm_user:crm_password_dev@localhost:5432/crm_demo \
//   node website/demo/seed.mjs
//
// Structural records (pipeline, automations) go through the real API so they
// have exactly the shape the app writes. History (messages, payments, past
// bookings, campaign stats) is backdated, which the API cannot do, so it is
// written with SQL — always scoped to the demo account's id.

import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const API = process.env.API_URL || 'http://localhost:3001/api/v1';
const DB = process.env.DATABASE_URL || 'postgres://crm_user:crm_password_dev@localhost:5432/crm_demo';
if (!/localhost|127\.0\.0\.1/.test(DB)) throw new Error('refusing to seed a non-local database');

export const DEMO = {
  account: 'Bloom & Co. Beauty Studio',
  name: 'Hannah Reed',
  email: 'hannah@bloomandco.demo',
  password: 'DemoPass2026!',
};

// Deterministic randomness, so re-seeding produces the same captures.
let seed = 42;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rand() * a.length)];
const between = (lo, hi) => Math.round(lo + rand() * (hi - lo));
const q = (s) => (s == null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`);
const ago = (days, hours = 0, mins = 0) => `now() - interval '${days} days ${hours} hours ${mins} minutes'`;

function sql(text) {
  return execFileSync('psql', [DB, '-v', 'ON_ERROR_STOP=1', '-Atq'], { input: text, encoding: 'utf8' });
}

async function call(method, path, token, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(json)}`);
  return json.data;
}

async function login() {
  try {
    return await call('POST', '/auth/login', null, { email: DEMO.email, password: DEMO.password });
  } catch {
    return call('POST', '/auth/register', null, {
      account_name: DEMO.account, name: DEMO.name, email: DEMO.email, password: DEMO.password,
    });
  }
}

const FIRST = ['Chloe', 'Tom', 'Nina', 'Kate', 'Isabel', 'Bella', 'Zoe', 'Ava', 'Fiona', 'Sam', 'Hazel', 'Tara', 'Yasmin', 'Charlie', 'Alice', 'Amy', 'Kevin', 'Wendy', 'Tessa', 'Grace', 'Emily', 'Priya', 'Brooke', 'Daisy', 'Lucy', 'Felix', 'Nora', 'Sarah', 'Laura', 'Rachel', 'Ethan', 'Olivia', 'Maya', 'Freya', 'Kyle', 'Rosa', 'Oscar', 'Anna', 'Jake', 'Sienna', 'Abby', 'Naomi', 'Zara', 'Leah', 'Nadia', 'Iris', 'Kieran', 'Aria', 'Eva', 'Camila', 'Ivy', 'Daniel', 'Holly', 'Mia', 'Bianca', 'Yara', 'Tina', 'Elena', 'Owen', 'Ines', 'Ruth', 'Joy', 'Megan', 'Bea'];
const LAST = ['Anderson', 'Brooks', 'Bell', 'Evans', 'Baker', 'Morgan', 'Nolan', 'Ortiz', 'Ingram', 'Hart', 'Dawson', 'Kelly', 'Kim', 'Navarro', 'Owens', 'Alvarez', 'Lane', 'Oliver', 'Reyes', 'Cole'];
const SOURCES = [['form', 'Website booking form'], ['inbound_sms', 'Texted the studio'], ['booking', 'Online booking'],
  ['manual', 'Walk-in'], ['import', 'Instagram lead list'], ['form', 'Bridal enquiry form']];
const TAGS = ['vip', 'bridal', 'new-client', 'loyalty', 'braids', 'nails', 'skincare', 'referral'];

const CONVERSATIONS = [
  ['Hi! Do you have any slots for knotless braids this Saturday?', 'Hi {first}! Yes 🙌 we have 10am and 2pm open this Saturday. Want me to lock one in for you?', 'The 10am please!', 'Done — you\'re booked for Saturday 10am with Sofia. You\'ll get a reminder the day before 💛'],
  ['How much is the bridal glam package for 6 people?', 'Congratulations {first}! 🎉 Our bridal party package for 6 is $1,150 and includes trial, glam and touch-up kit. Shall I send the full brochure?', 'Yes please, and can we pay in two parts?'],
  ['Just wanted to say thank you, my nails still look perfect after 3 weeks 😍', 'That makes our day, {first}! Here\'s 10% off your next visit as a thank you: BLOOM10'],
  ['Can I move my facial from Thursday to Friday?', 'Of course! Friday at 4pm works — I\'ve moved it for you. See you then ✨', 'Perfect, thanks!'],
  ['Is the payment link still valid? I want to pay the deposit now', 'Yes it is! Here you go — once it\'s paid your date is fully secured.', 'Paid 👍'],
  ['Do you do home service for events?', 'We do! Home service starts at $180 within 10 miles of the studio. What date are you thinking?'],
  ['Hello, I saw your Instagram ad for the skincare consult', 'Hi {first}! The 30-minute skin consult is free this month. Want to book a time?'],
];

const NOTES = ['Prefers Saturday mornings', 'Sensitive skin — patch test first', 'Referred by Nina', 'Bridal party of 6, wedding in December', 'Always books with Sofia'];

async function main() {
  const auth = await login();
  const token = auth.tokens.access_token;
  const accountId = auth.user.account_id;
  const userId = auth.user.id;
  const A = q(accountId);

  // Start clean so the seed is repeatable.
  sql(`
    DELETE FROM ai_escalations WHERE account_id=${A};
    DELETE FROM ai_recommendations WHERE account_id=${A};
    DELETE FROM form_submissions WHERE account_id=${A};
    DELETE FROM forms WHERE account_id=${A};
    DELETE FROM messages WHERE account_id=${A};
    DELETE FROM conversations WHERE account_id=${A};
    DELETE FROM deals WHERE account_id=${A};
    DELETE FROM tasks WHERE account_id=${A};
    DELETE FROM appointments WHERE account_id=${A};
    DELETE FROM appointment_types WHERE account_id=${A};
    DELETE FROM payment_requests WHERE account_id=${A};
    DELETE FROM campaigns WHERE account_id=${A};
    DELETE FROM journey_runs WHERE account_id=${A};
    DELETE FROM automations WHERE account_id=${A};
    DELETE FROM pipelines WHERE account_id=${A};
    DELETE FROM tags WHERE account_id=${A};
    DELETE FROM contacts WHERE account_id=${A};
    UPDATE accounts SET plan='pro', subscription_status='active', website='https://bloomandco.demo',
      business_address='214 Market Street, Austin, TX 78701', timezone='America/Chicago' WHERE id=${A};
    UPDATE users SET timezone='America/Chicago' WHERE account_id=${A};
  `);

  // Teammates, so assignment and the team list look real.
  const team = [['Sofia Martinez', 'sofia'], ['Liam Carter', 'liam']];
  const teamIds = [userId];
  for (const [name, handle] of team) {
    const id = randomUUID();
    teamIds.push(id);
    sql(`INSERT INTO users (id, account_id, email, name, role, password_hash, timezone)
         SELECT ${q(id)}, ${A}, ${q(`${handle}@bloomandco.demo`)}, ${q(name)}, 'member', password_hash, 'America/Chicago'
         FROM users WHERE id=${q(userId)}
         ON CONFLICT (email) DO NOTHING;`);
  }
  const realTeam = sql(`SELECT id FROM users WHERE account_id=${A} ORDER BY created_at`).trim().split('\n');

  // Tags.
  for (const t of TAGS) sql(`INSERT INTO tags (account_id, name) VALUES (${A}, ${q(t)}) ON CONFLICT DO NOTHING;`);

  // Contacts, spread over the last 120 days with growth toward today.
  const contacts = [];
  for (let i = 0; i < 64; i++) {
    // Every first name used once: a real client list rarely has four Chloes.
    const first = FIRST[i];
    const last = first === 'Olivia' ? 'Hart' : pick(LAST); // the story's bride, see seed-story.mjs
    const [stype, sdetail] = pick(SOURCES);
    const tags = [...new Set([pick(TAGS), ...(rand() > 0.5 ? [pick(TAGS)] : [])])];
    const daysAgo = Math.floor(Math.pow(rand(), 1.6) * 120);
    const c = {
      id: randomUUID(), first, name: `${first} ${last}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      phone: `+1 512 555 01${between(10, 99)}`,
      daysAgo,
    };
    contacts.push(c);
    sql(`INSERT INTO contacts (id, account_id, name, email, phone, source, source_type, notes, tags, assigned_to, created_at, updated_at, first_seen_at)
         VALUES (${q(c.id)}, ${A}, ${q(c.name)}, ${q(c.email)}, ${q(c.phone)}, ${q(sdetail)}, ${q(stype)},
         ${q(rand() > 0.6 ? pick(NOTES) : null)}, ARRAY[${tags.map(q).join(',')}]::text[], ${q(pick(realTeam))},
         ${ago(daysAgo, between(0, 10))}, ${ago(Math.max(0, daysAgo - 2))}, ${ago(daysAgo, between(0, 10))});`);
  }
  contacts.sort((a, b) => a.daysAgo - b.daysAgo);
  // The bridal enquiry thread goes to contacts[2]; make that the story's bride.
  { const bi = contacts.findIndex((c) => c.first === 'Olivia'); const [bride] = contacts.splice(bi, 1); contacts.splice(2, 0, bride); }

  // Pipeline + deals through the API.
  const stages = [
    { id: 'enquiry', name: 'New enquiry', order: 0 },
    { id: 'consult', name: 'Consultation booked', order: 1 },
    { id: 'quoted', name: 'Quote sent', order: 2 },
    { id: 'deposit', name: 'Deposit paid', order: 3 },
    { id: 'won', name: 'Won', order: 4 },
  ];
  const pipeline = await call('POST', '/pipelines', token, { name: 'Bridal & Events', stages });
  const dealNames = ['Bridal party glam (6)', 'Wedding day makeup', 'Corporate headshot glam', 'Birthday shoot glam',
    'Bridal trial + big day', 'Owambe party (4 guests)', 'Graduation glam', 'Engagement shoot', 'Bridal braids + styling',
    'Traditional wedding look', 'Prom glam (3)', 'Spa day for 5', 'Monthly nails membership', 'Skincare 6-week program'];
  const stageWeights = ['enquiry', 'enquiry', 'enquiry', 'consult', 'consult', 'consult', 'quoted', 'quoted', 'deposit', 'deposit', 'won', 'won', 'won', 'quoted'];
  dealNames.forEach((name, i) => {
    const c = contacts[i * 3 % contacts.length];
    const stage = stageWeights[i];
    const value = pick([180, 240, 350, 420, 650, 780, 950, 1150, 1400]);
    sql(`INSERT INTO deals (account_id, pipeline_id, contact_id, assigned_to, name, value, stage_id, probability, close_date, created_at, updated_at)
         VALUES (${A}, ${q(pipeline.id)}, ${q(c.id)}, ${q(pick(realTeam))}, ${q(`${name} — ${c.first}`)}, ${value}, ${q(stage)},
         ${({ enquiry: 20, consult: 40, quoted: 60, deposit: 85, won: 100 })[stage]}, (now() + interval '${between(3, 60)} days')::date,
         ${ago(between(2, 40))}, ${ago(between(0, 2))});`);
  });

  // Conversations with a real back-and-forth, newest first in the inbox.
  CONVERSATIONS.concat(CONVERSATIONS.slice(0, 4)).forEach((thread, i) => {
    const c = contacts[i + 1];
    const convId = randomUUID();
    const channel = i % 3 === 1 ? 'email' : 'sms';
    const startMins = i * 95 + 12;
    const unread = i < 3 && thread.length % 2 === 1;
    sql(`INSERT INTO conversations (id, account_id, contact_id, assigned_to, channel, status, last_message_at, created_at, updated_at, read_at)
         VALUES (${q(convId)}, ${A}, ${q(c.id)}, ${q(pick(realTeam))}, ${q(channel)}, 'open',
         now() - interval '${startMins} minutes', now() - interval '${startMins + 40} minutes', now() - interval '${startMins} minutes',
         ${unread ? 'NULL' : 'now()'});`);
    thread.forEach((text, j) => {
      const inbound = j % 2 === 0;
      const at = `now() - interval '${startMins + (thread.length - 1 - j) * 6} minutes'`;
      sql(`INSERT INTO messages (account_id, conversation_id, sent_by, direction, channel, content, status, created_at, sent_at, sent_content)
           VALUES (${A}, ${q(convId)}, ${inbound ? 'NULL' : q(userId)}, ${q(inbound ? 'inbound' : 'outbound')}, ${q(channel)},
           ${q(text.replace('{first}', c.first))}, ${q(inbound ? 'received' : 'delivered')}, ${at}, ${at}, ${inbound ? 'NULL' : q(text.replace('{first}', c.first))});`);
    });
  });

  // Booking types and appointments (past + upcoming week).
  const types = [['Knotless braids', 240], ['Signature facial', 60], ['Gel manicure + pedicure', 90], ['Bridal trial', 120], ['Skin consultation', 30]];
  const typeIds = types.map(([name, mins]) => {
    const id = randomUUID();
    // Studio hours: Mon-Sat, 9am-6pm studio time, 15 minutes between clients.
    const hours = { days: [1, 2, 3, 4, 5, 6], start_hour: 9, end_hour: 18, buffer_minutes: 15, min_notice_hours: 2 };
    sql(`INSERT INTO appointment_types (id, account_id, name, duration_minutes, description, slug, is_active, availability)
         VALUES (${q(id)}, ${A}, ${q(name)}, ${mins}, ${q(`Book your ${name.toLowerCase()} at Bloom & Co.`)}, ${q(name.toLowerCase().replace(/[^a-z]+/g, '-'))}, true, ${q(JSON.stringify(hours))}::jsonb);`);
    return [id, mins];
  });
  for (let d = -21; d <= 10; d++) {
    const n = d < 0 ? between(1, 3) : between(2, 4);
    for (let k = 0; k < n; k++) {
      const [tid, mins] = pick(typeIds);
      const hour = 9 + k * 2 + between(0, 1);
      const status = d < 0 ? (rand() > 0.08 ? 'completed' : 'no_show') : 'scheduled';
      sql(`INSERT INTO appointments (account_id, appointment_type_id, contact_id, assigned_to, starts_at, ends_at, status, created_at)
           VALUES (${A}, ${q(tid)}, ${q(pick(contacts).id)}, ${q(pick(realTeam))},
           date_trunc('day', now()) + interval '${d} days ${hour} hours',
           date_trunc('day', now()) + interval '${d} days ${hour} hours ${mins} minutes', ${q(status)}, ${ago(Math.max(0, -d) + 3)});`);
    }
  }

  // Payments: mostly paid, a few outstanding.
  for (let i = 0; i < 26; i++) {
    const paid = i > 3;
    const days = between(0, 45);
    const [desc, amt] = pick([['Bridal deposit', 300], ['Knotless braids', 120], ['Signature facial', 75], ['Gel mani + pedi', 65], ['Bridal party balance', 850], ['Skincare program', 420]]);
    sql(`INSERT INTO payment_requests (account_id, contact_id, provider, provider_ref, amount, currency, description, url, status, created_at, paid_at)
         VALUES (${A}, ${q(pick(contacts).id)}, 'paystack', ${q(`demo_${i}`)}, ${amt}, 'USD', ${q(desc)}, 'https://paystack.com/pay/demo',
         ${q(paid ? 'paid' : 'pending')}, ${ago(days + 1, between(1, 9), between(0, 59))}, ${paid ? ago(days, between(0, 8), between(0, 59)) : 'NULL'});`);
  }

  // Campaigns with stats.
  const campaigns = [
    ['December bridal season is open 💍', 'Book your bridal trial before Nov 30 and get the glam kit free', 'email', 'sent', 1840, 0.58, 0.19, 12],
    ['Weekend slots just opened ✨', 'Two free chairs this Saturday — first to reply gets 15% off', 'sms', 'sent', 620, 0, 0.27, 9],
    ['Your skin, but better: 6-week program', 'Introducing our 6-week skincare program', 'email', 'sent', 1510, 0.51, 0.14, 26],
    ['We miss you, come back for 20% off', 'It\'s been a while! Here\'s 20% off your next visit', 'email', 'sent', 430, 0.47, 0.22, 40],
    ['Black Friday glow-up week', 'Our biggest offer of the year', 'email', 'scheduled', 0, 0, 0, -6],
    ['Valentine\'s couple spa', 'Treat your person: couples spa for two', 'email', 'draft', 0, 0, 0, 0],
  ];
  for (const [name, subject, channel, status, sent, openRate, clickRate, days] of campaigns) {
    const stats = sent ? { sent, delivered: Math.round(sent * 0.98), opens: Math.round(sent * openRate), clicks: Math.round(sent * clickRate), unsubscribes: Math.round(sent * 0.004) } : {};
    sql(`INSERT INTO campaigns (account_id, created_by, name, subject, body_html, status, channel, scheduled_at, sent_at, stats, recipient_filter, created_at, updated_at)
         VALUES (${A}, ${q(userId)}, ${q(name)}, ${q(subject)}, ${q(`<h1>${subject}</h1><p>Hi {{first_name}}, ${subject.toLowerCase()}.</p>`)}, ${q(status)}, ${q(channel)},
         ${status === 'scheduled' ? `now() + interval '${-days} days'` : 'NULL'}, ${status === 'sent' ? ago(days) : 'NULL'},
         ${q(JSON.stringify(stats))}::jsonb, '{}'::jsonb, ${ago(Math.abs(days) + 2)}, ${ago(Math.max(0, days))});`);
  }

  // Automations through the API, so the builder renders them exactly.
  const automations = [
    {
      name: 'New lead → instant welcome + follow-up',
      triggers: [{ type: 'contact_created', config: {} }],
      actions: [
        { type: 'send_sms', config: { body: 'Hi {{first_name}}! Thanks for reaching out to Bloom & Co. 💛 Book your visit here: bloomandco.demo/book' } },
        { type: 'add_tag', config: { tag: 'new-client' } },
        { type: 'wait', config: { days: 2 } },
        { type: 'send_email', config: { subject: 'Your first visit is on us (almost) ✨', body: 'Hi {{first_name}}, here is 15% off your first appointment.' } },
        { type: 'create_task', config: { title: 'Call {{first_name}} if they have not booked', priority: 'normal' } },
      ],
    },
    {
      name: 'Appointment booked → reminder & review request',
      triggers: [{ type: 'appointment_booked', config: {} }],
      actions: [
        { type: 'send_sms', config: { body: 'You\'re booked, {{first_name}}! We\'ll text you a reminder the day before.' } },
        { type: 'wait', config: { days: 1 } },
        { type: 'send_email', config: { subject: 'How was your visit?', body: 'We\'d love a quick review — it helps small businesses like ours grow.' } },
      ],
    },
    {
      name: 'Win back clients after 60 days',
      triggers: [{ type: 'contact_created', config: {} }],
      actions: [
        { type: 'wait', config: { days: 60 } },
        { type: 'send_email', config: { subject: 'We miss you 💛 20% off inside', body: 'Come back and treat yourself, {{first_name}}.' } },
      ],
    },
  ];
  const autoIds = [];
  for (const a of automations) {
    const created = await call('POST', '/automations', token, a);
    autoIds.push(created.id);
    await call('PUT', `/automations/${created.id}`, token, { ...a, is_active: true }).catch(() => {});
  }
  sql(`UPDATE automations SET is_active=true WHERE account_id=${A};`);

  // Tasks.
  const tasks = [['Confirm bridal party headcount with Chloe', 'high', 1], ['Restock gel polish (OPI nudes)', 'normal', 2],
    ['Send quote for corporate headshots', 'urgent', 0], ['Follow up: deposit for December wedding', 'high', 0],
    ['Post weekend availability on Instagram', 'low', 3], ['Call back walk-in from Tuesday', 'normal', 1]];
  for (const [title, priority, due] of tasks) {
    sql(`INSERT INTO tasks (account_id, title, status, priority, due_at, assignee_user_id, created_by, created_at)
         VALUES (${A}, ${q(title)}, 'open', ${q(priority)}, now() + interval '${due} days 4 hours', ${q(pick(realTeam))}, ${q(userId)}, ${ago(between(0, 3))});`);
  }

  // Lead forms, filled in through the PUBLIC endpoint the way a customer would.
  const bridalForm = await call('POST', '/forms', token, {
    name: 'Bridal enquiry',
    fields: [
      { name: 'name', type: 'text', label: 'Your name', required: true },
      { name: 'email', type: 'email', label: 'Email', required: true },
      { name: 'phone', type: 'tel', label: 'Phone' },
      { name: 'message', type: 'textarea', label: 'Tell us about your day' },
    ],
  });
  await call('POST', '/forms', token, {
    name: 'Free skin consultation',
    fields: [
      { name: 'name', type: 'text', label: 'Your name', required: true },
      { name: 'email', type: 'email', label: 'Email', required: true },
    ],
  });
  for (const [name, email, message] of [
    ['Isla Brennan', 'isla.brennan@example.com', 'Wedding on 20 Feb, party of 5. Need a trial in January.'],
    ['Mateo Silva', 'mateo.silva@example.com', 'Engagement shoot next month, can you do on-location?'],
  ]) {
    await call('POST', `/public/forms/${bridalForm.id}/submit`, null, { values: { name, email, message } });
  }

  // AI Work: what Lydia's reasoning surfaces for a human to decide. Recorded
  // as proposals; nothing is executed until someone accepts.
  const byName = (first) => contacts.find((c) => c.first === first) || contacts[0];
  const recs = [
    ['contact', byName('Olivia'), 'send_message', 'Send Olivia the split-payment link for the bridal package',
      'She asked to pay in two parts and has not had a reply for over an hour. Bridal leads that wait more than a day rarely book.', 0.86],
    ['contact', byName('Chloe'), 'create_task', 'Call Chloe about the corporate headshot quote',
      'The quote was sent 4 days ago with no reply. Phone follow-ups on quotes over $500 close more often than email.', 0.74],
    ['contact', byName('Alice'), 'add_tag', 'Tag Alice as VIP',
      'Six paid visits in 90 days and two referrals. She qualifies for the loyalty offer.', 0.91],
    ['contact', byName('Felix'), 'send_message', 'Win back Felix with the 20% returning-client offer',
      'Last visit was 74 days ago; Felix used to book every 4 weeks.', 0.68],
  ];
  for (const [otype, c, cls, desc, reason, conf] of recs) {
    sql(`INSERT INTO ai_recommendations (account_id, object_type, object_id, action_class, description, reason, based_on, confidence, requires_approval, status, occurred_at)
         VALUES (${A}, ${q(otype)}, ${q(c.id)}, ${q(cls)}, ${q(desc)}, ${q(reason)}, ${q(JSON.stringify([c.id]))}::jsonb, ${conf}, true, 'proposed', ${ago(0, between(1, 5))});`);
  }
  for (const [c, code, reason, action, urgency] of [
    [byName('Joy'), 'delivery_failed', 'The appointment reminder to Joy bounced twice. Her email address looks mistyped.', 'Confirm her email by phone before Saturday.', 'high'],
    [byName('Megan'), 'negative_sentiment', 'Megan said her gel set lifted after 4 days and asked for a fix.', 'Offer a free repair slot this week.', 'urgent'],
  ]) {
    sql(`INSERT INTO ai_escalations (account_id, object_type, object_id, reason_code, reason, recommended_action, urgency, status, occurred_at)
         VALUES (${A}, 'contact', ${q(c.id)}, ${q(code)}, ${q(reason)}, ${q(action)}, ${q(urgency)}, 'open', ${ago(0, between(1, 3))});`);
  }

  // Agency: client workspaces this owner manages. Created once; they are
  // separate tenants, so the reset above deliberately does not touch them.
  // Remove workspaces a previous tour recording created, keeping the three below.
  const KEEP = ['Glow Spa Riverside', 'Crown Barbers Downtown', 'FitHub Eastside'];
  sql(`DELETE FROM accounts WHERE parent_account_id=${A} AND name NOT IN (${KEEP.map(q).join(',')});`);
  const subs = await call('GET', '/sub-accounts', token);
  if (!subs || subs.length === 0) {
    for (const [name, owner, email] of [
      ['Glow Spa Riverside', 'Emma Lowe', 'emma@glowspa.demo'],
      ['Crown Barbers Downtown', 'Marcus Reid', 'marcus@crownbarbers.demo'],
      ['FitHub Eastside', 'Jess Park', 'jess@fithub.demo'],
    ]) await call('POST', '/sub-accounts', token, { name, owner_name: owner, owner_email: email });
  }

  console.log(JSON.stringify({ accountId, contacts: contacts.length, automations: autoIds.length }));
}

main().catch((e) => { console.error(e); process.exit(1); });
