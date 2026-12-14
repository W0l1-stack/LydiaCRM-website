// Submits one work request through the bride's customer portal UI (the real customer flow).
const { chromium } = require('/home/user/crm/website/node_modules/@playwright/test');
const fs = require('fs');
const { accountId, token } = JSON.parse(fs.readFileSync(__dirname + '/portal-demo-token.txt', 'utf8'));
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium',
    proxy: { server: process.env.HTTPS_PROXY || process.env.https_proxy, bypass: 'lydiacrm.duckdns.org,localhost,127.0.0.1' },
    args: ['--host-resolver-rules=MAP lydiacrm.duckdns.org:443 127.0.0.1:8443, EXCLUDE localhost'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'America/Chicago', ignoreHTTPSErrors: true });
  await ctx.addCookies([{ name: '__Host-lydia_portal', value: token, domain: 'lydiacrm.duckdns.org', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }]);
  const p = await ctx.newPage();
  await p.goto(`https://lydiacrm.duckdns.org/p/${accountId}`, { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /request work/i }).click();
  await p.waitForTimeout(800);
  const fields = await p.evaluate(() => [...document.querySelectorAll('textarea,input,select')].map((e) => `${e.tagName}#${e.id}[${e.name}] ${e.getAttribute('aria-label') || e.placeholder || ''}`));
  console.log('fields:', fields);
  await p.locator('textarea').first().fill('Could you add my mum\'s makeup on the wedding morning? Same soft glam as mine, about 45 minutes.');
  const timing = p.locator('input[name="preferred_timing"], input#preferred_timing, input[placeholder*="ime" i]').first();
  if (await timing.count()) await timing.fill('Saturday 9 January, before 9:00');
  await p.screenshot({ path: process.argv[2] + '/portal-request-form.png' });
  await p.getByRole('button', { name: /send|submit|request/i }).last().click();
  await p.waitForTimeout(1800);
  await p.screenshot({ path: process.argv[2] + '/portal-request-sent.png' });
  console.log('after:', (await p.evaluate(() => document.body.innerText)).slice(0, 300).replace(/\s+/g, ' '));
  await b.close();
})();
