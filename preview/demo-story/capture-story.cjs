// Captures the seeded Bloom & Co story from the LOCAL app (latest UI), desktop and phone, including the
// bride's customer portal, and scans each screen's visible text for leaks and weak states.
// Runs through same-origin-proxy.cjs at the app's own origin (staff sign-in and the portal require it). Austin time zone.
const { chromium } = require('/home/user/crm/website/node_modules/@playwright/test');
const fs = require('fs');
const OUT = process.argv[2];
// The browser maps the app's public hostname to the local proxy (TLS on 8443); nothing reaches the real site.
const APP = 'https://lydiacrm.duckdns.org', API = 'http://127.0.0.1:3001/api/v1';
const LOGIN = { email: 'hannah@bloomandco.demo', password: 'DemoPass2026!' };
const TZ = 'America/Chicago';
for (const d of ['desktop', 'phone', 'portal']) fs.mkdirSync(`${OUT}/${d}`, { recursive: true });

const LEAK = [/localhost/i, /127\.0\.0\.1/, /\bE2E\b/, /example\.test/i, /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i, /eyJ[A-Za-z0-9_-]{10,}/, /DemoPass/i,
  /lagos|nigeria|lekki|\+234|naira|₦/i];
const WEAK = [/not configured/i, /isn't connected/i, /unavailable/i, /something went wrong/i, /\bfailed\b/i, /\berror\b/i, /no .* yet/i,
  /nothing needs you/i, /give lydia the basics/i, /skip setup/i, /page not found/i, /sign in to the portal/i];

async function api(path, token) {
  const r = await fetch(API + path, { headers: { Authorization: 'Bearer ' + token } });
  const d = (await r.json()).data; return Array.isArray(d) ? d : (d?.items || d);
}
async function settle(p, ms = 1600) { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms); }
async function hideChrome(p) {
  await p.evaluate(() => { for (const el of document.querySelectorAll('body *')) { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (s.position === 'fixed' && parseFloat(s.bottom) >= 0 && parseFloat(s.bottom) < 140 && r.height < 90 && r.width < 120) el.style.visibility = 'hidden';
    // The transient 'AI is not set up yet' notice (no AI key on the local stack); listed as a known limit.
    if (s.position === 'fixed' && /AI is not set up yet/.test(el.textContent || '') && r.height < 160) el.style.visibility = 'hidden'; } });
}
async function login(p) {
  await p.goto(APP + '/login', { waitUntil: 'networkidle' });
  await p.fill('#email', LOGIN.email); await p.fill('#password', LOGIN.password);
  await p.getByRole('button', { name: /sign in/i }).click(); await p.waitForURL((u) => !/\/login/.test(u.pathname)).catch(() => {}); await settle(p);
}
async function scan(p, dev, name, report) {
  const text = await p.evaluate(() => document.body.innerText);
  const leaks = LEAK.map((r) => (text.match(r) || [])[0]).filter(Boolean);
  const weak = WEAK.map((r) => (text.match(new RegExp('.{0,40}' + r.source + '.{0,40}', r.flags)) || [])[0]).filter(Boolean);
  report.push({ dev, name, url: p.url().replace(APP, ''), leaks, weak });
  console.log(dev, name, p.url().replace(APP, ''), leaks.length ? 'LEAK ' + JSON.stringify(leaks) : '', weak.length ? 'WEAK ' + JSON.stringify(weak).slice(0, 220) : '');
}

(async () => {
  const tok = (await (await fetch(API + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(LOGIN) })).json()).data.tokens.access_token;
  const bride = (await api('/contacts?search=Olivia%20Hart', tok))[0];
  const quote = (await api('/quotes', tok)).find((x) => x.number === 'Q-0001');
  const job = (await api('/jobs', tok)).find((x) => x.number === 'J-0001');
  const inv = (await api('/invoices', tok)).find((x) => x.number === 'INV-0001');
  const tickets = await api('/tickets', tok);
  const ticket = tickets.find((t) => /trial/i.test(t.subject)) || tickets[0];
  const auto = (await api('/automations', tok)).find((a) => a.name.startsWith('Quote accepted'));
  const portal = JSON.parse(fs.readFileSync(__dirname + '/portal-demo-token.txt', 'utf8'));

  const openThread = async (p) => { await p.getByText('Olivia Hart').first().click(); };
  const executions = async (p) => { await p.getByRole('button', { name: /^Executions$/ }).first().click().catch(() => p.getByText('Executions').first().click()); };
  const DESK = [
    ['01-dashboard', '/'], ['02-action-center', '/action-center'],
    ['03-inbox-olivia', '/conversations', openThread], ['04-contact-olivia', `/contacts/${bride.id}`],
    ['05-pipeline', '/pipeline'], ['06-quote-q0001', `/quotes/${quote.id}`], ['07-quotes', '/quotes'],
    ['08-jobs', '/jobs'], ['09-job-j0001', `/jobs/${job.id}`],
    ['10-dispatch', '/work/schedule/dispatch'], ['11-my-day', '/work/schedule/myday'],
    ['12-requests', '/work/intake/requests'], ['13-help-desk', '/work/intake/tickets'], ['14-ticket', `/tickets/${ticket.id}`],
    ['15-tasks', '/work/tasks'], ['16-calendar', '/calendar'],
    ['17-invoices', '/invoices'], ['18-ready-to-invoice', '/invoices/ready'], ['19-invoice-inv0001', `/invoices/${inv.id}`],
    ['20-automation', `/automations/${auto.id}`], ['21-automation-executions', `/automations/${auto.id}`, executions],
    ['22-ai-work', '/ai-work'], ['23-brain', '/brain'], ['24-campaigns', '/campaigns'], ['25-analytics', '/analytics'],
    ['26-contacts', '/contacts'], ['27-companies', '/companies'], ['28-agency', '/agency'],
  ];
  const PHONE = [['01-dashboard', '/'], ['03-inbox-olivia', '/conversations', openThread], ['09-job-j0001', `/jobs/${job.id}`],
    ['11-my-day', '/work/schedule/myday'], ['19-invoice-inv0001', `/invoices/${inv.id}`], ['10-dispatch', '/work/schedule/dispatch'], ['02-action-center', '/action-center']];
  const PORTAL = [['p1-home', null], ['p2-invoices', /invoices/i], ['p3-visits', /visits/i], ['p4-service-reports', /service reports/i]];

  const report = [];
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium',
    proxy: { server: process.env.HTTPS_PROXY || process.env.https_proxy, bypass: 'lydiacrm.duckdns.org,localhost,127.0.0.1' },
    args: ['--host-resolver-rules=MAP lydiacrm.duckdns.org:443 127.0.0.1:8443, EXCLUDE localhost'] });
  for (const [dev, set, vp] of [['desktop', DESK, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }],
    ['phone', PHONE, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext({ ...vp, timezoneId: TZ, locale: 'en-US', ignoreHTTPSErrors: true }); const p = await ctx.newPage(); await login(p);
    for (const [name, route, act] of set) {
      try {
        await p.goto(APP + route); await settle(p);
        if (act) { await act(p); await settle(p, 1200); }
        await hideChrome(p); await p.screenshot({ path: `${OUT}/${dev}/${name}.png` }); await scan(p, dev, name, report);
      } catch (e) { report.push({ dev, name, error: e.message.slice(0, 120) }); console.log(dev, name, 'FAILED', e.message.slice(0, 120)); }
    }
    await ctx.close();
  }
  // Customer portal (what the bride sees), phone and desktop.
  for (const [dev, vp] of [['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }],
    ['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }]]) {
    const ctx = await b.newContext({ ...vp, timezoneId: TZ, locale: 'en-US', ignoreHTTPSErrors: true });
    await ctx.addCookies([{ name: '__Host-lydia_portal', value: portal.token, domain: 'lydiacrm.duckdns.org', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }]);
    const p = await ctx.newPage();
    for (const [name, button] of PORTAL) {
      try {
        await p.goto(`${APP}/p/${portal.accountId}`); await settle(p, 1400);
        if (button) { await p.getByRole('button', { name: button }).first().click(); await settle(p, 1200); }
        await p.screenshot({ path: `${OUT}/portal/${name}-${dev}.png` }); await scan(p, 'portal-' + dev, name, report);
      } catch (e) { report.push({ dev: 'portal-' + dev, name, error: e.message.slice(0, 120) }); console.log('portal', dev, name, 'FAILED', e.message.slice(0, 120)); }
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(OUT + '/report.json', JSON.stringify(report, null, 2));
  console.log('done', report.length);
})();
