// LydiaCRM Developers: signed-in API key and webhook console.
//
// Security model:
// - The API host is chosen from a fixed list below, never from the page
//   address, so a crafted link cannot send a password elsewhere.
// - The LydiaCRM API allows this site's own address (HOME) WITHOUT credentials and only on
//   the sign-in, key, webhook, branch and Beta control-plane paths. No cookie
//   crosses; the short-lived access token from sign-in lives in this tab's
//   memory only and is never stored, logged or put in a URL.
// - A new key's secret is shown once and cleared from the page on request.
(() => {
  'use strict';

  // Sign-in works at one address only, and nothing else is published there. A
  // copy on GitHub Pages shares its origin with other sites, so it only sends
  // people on. Its form stays switched off, because the code below never runs.
  const HOME = 'https://developers.lydiacrm.duckdns.org/developers/manage.html';
  if (/(^|\.)github\.io$/.test(location.hostname)) {
    const status = document.querySelector('#signin-status');
    const link = document.createElement('a');
    link.href = HOME + location.hash;
    link.textContent = 'Open Manage at its new address';
    status.replaceChildren('Manage has moved. ', link);
    location.replace(link.href);
    return;
  }

  const ENVIRONMENTS = {
    production: { label: 'Your LydiaCRM workspace', api: 'https://lydiacrm.duckdns.org/api/v1' },
    // Filled in once the isolated Beta sandbox has its HTTPS address.
    sandbox: { label: 'Beta sandbox', api: '' },
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const state = { env: null, token: null, me: null, betaOps: [], enrollment: null, branches: [] };
  let generation = 0;
  let requests = new AbortController();
  class ObsoleteSession extends Error {}
  const stale = (err) => err instanceof ObsoleteSession || err?.name === 'AbortError';
  const invalidate = () => { generation++; requests.abort(); requests = new AbortController(); };

  const text = (s) => document.createTextNode(s == null ? '' : String(s));
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children) node.append(c instanceof Node ? c : text(c));
    return node;
  }
  // On a phone a row turns into a block, so each cell carries its column name.
  function fillRows(selector, rows) {
    const heads = $$(selector + ' thead th').map((h) => h.textContent);
    rows.forEach((row) => [...row.children].forEach((cell, i) => { if (heads[i] && heads[i] !== 'Actions' && !cell.hasAttribute('colspan')) cell.setAttribute('data-label', heads[i]); }));
    $(selector + ' tbody').replaceChildren(...rows);
  }
  const when = (iso) => (iso ? new Date(iso).toLocaleString() : '—');
  const readableError = (err) => err instanceof TypeError ? 'This page cannot reach LydiaCRM right now, so nothing was changed. See “If sign-in cannot connect” below.' : err.message;
  const say = (id, msg, bad = false) => { const n = $(id); n.textContent = msg; n.classList.toggle('bad', bad); };

  async function api(method, path, body, { auth = true } = {}) {
    const current = generation;
    const headers = { 'Content-Type': 'application/json' };
    if (auth) headers.Authorization = `Bearer ${state.token}`;
    const res = await fetch(state.env.api + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: requests.signal });
    let json = null;
    try { json = await res.json(); } catch { /* empty */ }
    if (current !== generation) throw new ObsoleteSession();
    if (res.status === 401 && auth) { signOut('Your sign-in ended. Please sign in again.'); throw new ObsoleteSession(); }
    if (!res.ok) throw Object.assign(new Error(json?.error?.message || `Request failed (${res.status})`), { code: json?.error?.code, status: res.status });
    return json?.data;
  }

  // ---------------------------------------------------------------- sign-in
  // A key outlives the sign-in that made it, so this site always asks for a
  // second step. LydiaCRM itself keeps its own rule.
  function askForSecondStep() {
    say('#signin-status', '', true);
    $('#signin-status').append('Your password is right, but Developers also needs two-step sign-in, and yours is not set up yet. ', el('a', { href: new URL('/settings?section=account', state.env.api).href }, 'Turn on Multi-factor sign-in in LydiaCRM'), ' under Settings, Account, then sign in here again. You need an authenticator app on your phone.');
  }
  let pendingChallenge = null;
  async function signedIn(tokens) {
    if (!tokens?.access_token) throw new Error('Sign-in did not return an access token.');
    state.token = tokens.access_token; // the refresh token is deliberately dropped
    $('#signin-form').reset();
    $('#mfa-form').hidden = true;
    await loadConsole();
  }

  $('#signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    invalidate();
    pendingChallenge = null;
    $('#mfa-form').reset();
    $('#mfa-form').hidden = true;
    $('#signin-form input[name=password]').value = '';
    state.env = ENVIRONMENTS[form.get('env')];
    if (!state.env?.api) { say('#signin-status', 'The Beta sandbox address is not published yet.', true); return; }
    say('#signin-status', 'Signing in…');
    const current = generation;
    $('#signin-form button').disabled = true;
    try {
      const data = await api('POST', '/auth/login', { email: form.get('email'), password: form.get('password') }, { auth: false });
      if (data?.mfa) {
        if (data.mfa.step !== 'verify') { askForSecondStep(); return; }
        pendingChallenge = data.mfa.challenge;
        $('#mfa-form').hidden = false;
        $('#mfa-form input').focus();
        say('#signin-status', 'Enter the code from your authenticator app.');
        return;
      }
      await signedIn(data.tokens);
    } catch (err) { if (err.code === 'mfa_setup_required') askForSecondStep(); else if (!stale(err)) say('#signin-status', readableError(err), true); }
    finally { if (current === generation) $('#signin-form button').disabled = false; }
  });

  $('#mfa-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const current = generation;
    $('#mfa-form button').disabled = true;
    try {
      const data = await api('POST', '/auth/mfa/verify', { challenge: pendingChallenge, code: new FormData(e.target).get('code') }, { auth: false });
      pendingChallenge = null;
      e.target.reset();
      await signedIn(data.tokens);
    } catch (err) { if (!stale(err)) say('#signin-status', readableError(err), true); }
    finally { if (current === generation) $('#mfa-form button').disabled = false; }
  });

  function signOut(msg = '') {
    invalidate();
    Object.assign(state, { env: null, token: null, me: null, betaOps: [], enrollment: null, branches: [] });
    pendingChallenge = null;
    hideSecret();
    ['#signin-form', '#mfa-form', '#key-form', '#hook-form', '#out-form'].forEach((selector) => $(selector).reset());
    $('#out-form input[name=signing_secret]').type = 'password';
    $('#signin-form button').disabled = false;
    $('#mfa-form button').disabled = false;
    $('#mfa-form').hidden = true;
    $('#who').textContent = '';
    $('#console-status').textContent = '';
    $('#out-status').textContent = 'Loading…';
    $('#out-disconnect').hidden = true;
    $('#deliveries-title').textContent = 'Delivery history';
    $('#deliveries').hidden = true;
    ['#keys-table tbody', '#hooks-table tbody', '#out-table tbody', '#deliveries tbody', '#activity-table tbody', '#beta-events tbody', '#enroll-branches'].forEach((selector) => $(selector).replaceChildren());
    $('#beta-enroll-note').textContent = '';
    $('#beta-branches').replaceChildren($('#beta-branches legend'));
    $('#beta-ops').replaceChildren($('#beta-ops legend'), $('#beta-ops > p'));
    $('#beta-fields').hidden = true;
    $('#standard-scopes').hidden = false;
    $('#beta-kind').hidden = true;
    $('#beta-enrollment').hidden = true;
    $('#beta-events').hidden = true;
    $('#t-keys').click();
    $('#console').hidden = true;
    $('#signin').hidden = false;
    say('#signin-status', msg);
  }
  // Ends the sign-in on the server too, so a copy of it stops working at once.
  // The page clears first and never waits for the network.
  async function endSession(msg) {
    const { env, token } = state;
    signOut(msg);
    if (!token) return;
    const current = generation;
    let ended = false;
    try { ended = [204, 401].includes((await fetch(env.api + '/auth/console/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' })).status); } catch { /* said below */ }
    if (!ended && current === generation) say('#signin-status', msg + ' LydiaCRM could not be reached to end this sign-in on the server too. It ends by itself within 30 minutes.', true);
  }
  $('#signout').addEventListener('click', () => endSession('Signed out.'));

  // ---------------------------------------------------------------- console
  async function loadConsole() {
    try {
      state.me = await api('GET', '/me');
    } catch (err) { if (!stale(err)) signOut(readableError(err)); return; }
    const role = state.me?.role;
    if (role !== 'owner' && role !== 'admin') {
      endSession('Only a workspace owner or admin can manage keys and webhooks.');
      return;
    }
    $('#signin').hidden = true;
    $('#console').hidden = false;
    $('#who').textContent = `${state.me.email} · ${role} · ${state.env.label}`;
    const wanted = tabs.find((t) => t.id === 't-' + location.hash.slice(1));
    if (wanted) openTab(wanted);
    await Promise.all([loadKeys(), loadHooks(), loadOutgoing(), loadActivity()]);
  }

  // Tabs: one tab stop, arrow keys move, and #keys, #incoming or #outgoing in
  // the address opens that tab after sign-in.
  const tabs = $$('[role=tab]');
  function openTab(tab, focus) {
    if (tab.getAttribute('aria-selected') !== 'true') say('#console-status', '');
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((tab, i) => {
    tab.tabIndex = i ? -1 : 0;
    tab.addEventListener('click', () => { openTab(tab); if (tab.id === 't-incoming' && state.token) loadHooks(); });
    tab.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      openTab(tabs[(to + tabs.length) % tabs.length], true);
    });
  });

  // ---------------------------------------------------------------- keys
  async function loadKeys() {
    const rows = [];
    try {
      const keys = await api('GET', '/api-keys');
      for (const k of keys) rows.push({ ...k, type: 'Quick Start', access: (k.scopes || []).join(', '), active: !k.revoked_at && (!k.expires_at || new Date(k.expires_at) > new Date()), beta: false });
      // A server without Beta answers 404, and then nothing about it is shown.
      const beta = await api('GET', '/developer/beta').catch((err) => { if (err.status === 404) return null; throw err; });
      ['#beta-kind', '#beta-enrollment', '#beta-events'].forEach((sel) => { $(sel).hidden = !beta; });
      if (beta) {
        state.betaOps = beta.operations; state.enrollment = beta.enrollment;
        state.branches = (await api('GET', '/branches')).filter((b) => !b.archived);
        renderBetaControls();
        for (const k of beta.keys) rows.push({ ...k, type: 'Beta', access: `${k.operations.length} call${k.operations.length === 1 ? '' : 's'} · until ${when(k.expires_at)}`, beta: true });
        loadEvents();
      }
    } catch (err) { if (stale(err)) return; say('#console-status', readableError(err), true); }
    const body = $('#keys-table tbody');
    fillRows('#keys-table', rows.map((k) => el('tr', {},
      el('td', {}, k.name), el('td', {}, k.type), el('td', {}, el('code', {}, k.key_prefix + '…')), el('td', {}, k.access),
      el('td', {}, when(k.last_used_at)), el('td', {}, k.active ? 'Active' : k.revoked_at ? 'Revoked' : 'Inactive'),
      el('td', {},
        k.active ? el('button', { type: 'button', class: 'quiet', onclick: () => rotate(k) }, 'Rotate') : '',
        k.active ? el('button', { type: 'button', class: 'danger', onclick: () => revoke(k) }, 'Revoke') : ''),
    )));
    if (!rows.length) body.append(el('tr', {}, el('td', { colspan: 7 }, 'No keys yet.')));
  }

  function renderBetaControls() {
    const en = state.enrollment;
    const branchBoxes = (name, selected) => state.branches.map((b) => el('label', {}, el('input', { type: 'checkbox', name, value: b.id, checked: selected.includes(b.id) }), ` ${b.name}`));
    $('#enroll-branches').replaceChildren(el('p', {}, (en.enabled ? 'This workspace is opted in.' : 'This workspace is not opted in.') + (en.paused ? ' Beta is paused for everyone right now. Your keys work again when it resumes.' : '') + (state.branches.length ? '' : ' It has no branches, so a Beta key reaches the whole workspace. If you add a branch later, opt in again to choose.')), ...branchBoxes('enroll-branch', en.branch_ids || []));
    $('#beta-enroll-note').textContent = en.paused ? 'Beta is paused for everyone right now, so no new Beta key can be made.' : en.enabled ? 'A Beta key works on your real data. It reaches only the calls and branches you choose here, and stops when you opt out.' : 'First opt this workspace in, under “Beta opt-in” below. Then come back here to make the key.';
    // Opted in, there is only something to press if the branches can change.
    $('#enroll-on').textContent = en.enabled ? 'Change the branches' : 'Opt in';
    $('#enroll-on').hidden = en.enabled && !state.branches.length;
    $('#enroll-off').hidden = !en.enabled;
    const legend = $('#beta-branches legend');
    $('#beta-branches').hidden = !state.branches.length;
    $('#beta-branches').replaceChildren(legend, ...state.branches.filter((b) => (en.branch_ids || []).includes(b.id)).map((b) => el('label', {}, el('input', { type: 'checkbox', name: 'branch', value: b.id, checked: true }), ` ${b.name}`)));
    const opsField = $('#beta-ops');
    const keep = [opsField.querySelector('legend'), opsField.querySelector('p')];
    const groups = {};
    for (const op of state.betaOps) (groups[op.family] ||= []).push(op);
    opsField.replaceChildren(...keep, ...Object.entries(groups).map(([family, ops]) => el('fieldset', { class: 'family' }, el('legend', {}, family),
      ...ops.map((op) => el('label', {}, el('input', { type: 'checkbox', name: 'op', value: op.id }), ' ', el('code', {}, `${op.method} ${op.path}`), ` · ${op.scope}`)))));
  }

  $('#ops-all').addEventListener('click', () => $$('#beta-ops input[name=op]').forEach((i) => { i.checked = true; }));
  $('#ops-none').addEventListener('click', () => $$('#beta-ops input[name=op]').forEach((i) => { i.checked = false; }));
  $$('#kind-field input').forEach((r) => r.addEventListener('change', () => {
    const beta = $('#kind-field input:checked').value === 'beta';
    $('#beta-fields').hidden = !beta;
    $('#standard-scopes').hidden = beta;
  }));

  $('#enroll-on').addEventListener('click', async () => {
    const branch_ids = $$('#enroll-branches input:checked').map((i) => i.value), now = state.enrollment || {};
    if (now.enabled && branch_ids.length === now.branch_ids.length && branch_ids.every((b) => now.branch_ids.includes(b))) { say('#console-status', 'Nothing changed. This workspace is already opted in with these branches.'); return; }
    if (now.enabled && !confirm('Change the branches? Every Beta key made so far stops at once, and you make new ones.')) return;
    try { await api('PUT', '/developer/beta/enrollment', { enabled: true, branch_ids }); say('#console-status', 'Opted in. Now choose Beta key above and create one.'); loadKeys(); }
    catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  });
  $('#enroll-off').addEventListener('click', async () => {
    if (!confirm('Opt out of Beta? Every Beta key for this workspace stops on its next request.')) return;
    try { await api('PUT', '/developer/beta/enrollment', { enabled: false, branch_ids: [] }); say('#console-status', 'Opted out. Beta keys no longer work.'); loadKeys(); }
    catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  });

  $('#key-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const beta = f.get('kind') === 'beta';
    try {
      const key = beta
        ? await api('POST', '/developer/beta/keys', { name: f.get('name'), operations: f.getAll('op'), branch_ids: f.getAll('branch'), expires_in_hours: Number(f.get('hours')) })
        : await api('POST', '/api-keys', { name: f.get('name'), scopes: f.getAll('scope') });
      showSecret(key.secret);
      e.target.querySelector('input[name=name]').value = '';
      loadKeys();
      loadActivity();
    } catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  });

  async function revoke(k) {
    if (!confirm(`Revoke “${k.name}”? Anything using it stops working at once.`)) return;
    try { await api('DELETE', k.beta ? `/developer/beta/keys/${k.id}` : `/api-keys/${k.id}`); if ($('#secret-value').textContent.startsWith(k.key_prefix)) hideSecret(); say('#console-status', `Revoked ${k.name}.`); loadKeys(); loadActivity(); }
    catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  }
  async function rotate(k) {
    if (!confirm(`Rotate “${k.name}”? The old key stops now and a new one is shown once. To switch over without a gap, make a second key first and revoke this one later.`)) return;
    try { const key = k.beta ? await api('POST', `/developer/beta/keys/${k.id}/rotate`) : await api('POST', `/api-keys/${k.id}/rotate`); showSecret(key.secret); say('#console-status', `Rotated ${k.name}. The old key no longer works.`); loadKeys(); loadActivity(); }
    catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  }

  function showSecret(secret) { $('#secret-value').textContent = secret; $('#secret').hidden = false; $('#secret').scrollIntoView({ block: 'nearest' }); }
  function hideSecret() { $('#secret-value').textContent = ''; $('#secret').hidden = true; }
  $('#hide-secret').addEventListener('click', hideSecret);
  $('#copy-secret').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#secret-value').textContent); say('#console-status', 'Copied.'); } catch { say('#console-status', 'Select the key and copy it.', true); }
  });

  async function loadEvents() {
    try {
      const events = await api('GET', '/developer/beta/events');
      fillRows('#beta-events', events.slice(0, 50).map((ev) => el('tr', {}, el('td', {}, when(ev.occurred_at)), el('td', {}, ev.operation_id || '—'), el('td', {}, ev.outcome), el('td', {}, ev.reason), el('td', {}, ev.request_id || ''))));
    } catch { /* events are optional */ }
  }

  // ---------------------------------------------------------------- incoming
  async function loadHooks() {
    try {
      const hooks = await api('GET', '/webhooks/inbound');
      const origin = new URL(state.env.api).origin;
      fillRows('#hooks-table', hooks.map((h) => el('tr', {},
        el('td', {}, h.name), el('td', {}, el('code', {}, new URL(h.url, origin).href)), el('td', {}, h.received_count), el('td', {}, when(h.last_received_at)),
        el('td', {}, el('button', { type: 'button', class: 'quiet', onclick: () => loadDeliveries(h) }, 'History'), el('button', { type: 'button', class: 'danger', onclick: () => deleteHook(h) }, 'Delete')))));
      if (!hooks.length) $('#hooks-table tbody').append(el('tr', {}, el('td', { colspan: 5 }, 'No incoming webhooks yet.')));
    } catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  }
  $('#hook-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('POST', '/webhooks/inbound', { name: new FormData(e.target).get('name') || 'Incoming webhook' }); e.target.reset(); loadHooks(); loadActivity(); }
    catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  });
  async function deleteHook(h) {
    if (!confirm(`Delete “${h.name}”? Anything posting to it stops working at once.`)) return;
    try { await api('DELETE', `/webhooks/inbound/${h.id}`); loadHooks(); loadActivity(); $('#deliveries').hidden = true; }
    catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  }
  async function loadDeliveries(h) {
    try {
      const list = await api('GET', `/webhooks/inbound/${h.id}/deliveries`);
      $('#deliveries-title').textContent = `Delivery history: ${h.name}`;
      fillRows('#deliveries', list.map((d) => el('tr', {}, el('td', {}, when(d.received_at)), el('td', {}, `${d.payload_bytes} bytes`), el('td', {}, d.has_idempotency_key ? 'Yes' : 'No'), el('td', {}, d.contact_id ? 'Yes' : 'No'))));
      if (!list.length) $('#deliveries tbody').append(el('tr', {}, el('td', { colspan: 4 }, 'Nothing received yet.')));
      $('#deliveries').hidden = false;
    } catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  }

  // ---------------------------------------------------------------- outgoing
  async function loadOutgoing() {
    try {
      const conns = await api('GET', '/integrations/connections');
      const hook = conns.find((c) => c.kind === 'automation_webhook');
      $('#out-status').textContent = hook ? `Connected (${hook.provider.replace('_webhook', '')}${hook.from ? ', ' + hook.from : ''}). ${hook.signed ? 'Calls are signed with your secret.' : 'No signing secret is entered, so you cannot check who sent a call. To change that, connect again with one.'}` : 'No endpoint connected, and no signing secret entered.';
      signedNow = Boolean(hook?.signed);
      $('#out-disconnect').hidden = !hook;
      const list = await api('GET', '/webhooks/outbound/deliveries');
      fillRows('#out-table', list.map((d) => el('tr', {}, el('td', {}, when(d.occurred_at)), el('td', {}, d.status), el('td', {}, d.automation_name || '—'), el('td', {}, d.detail || ''))));
      if (!list.length) $('#out-table tbody').append(el('tr', {}, el('td', { colspan: 4 }, 'No deliveries yet.')));
      return true;
    } catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  }
  $('#out-refresh').addEventListener('click', async () => { say('#console-status', 'Refreshing…'); if (await loadOutgoing()) say('#console-status', 'Delivery history is up to date.'); });
  let signedNow = false;
  // Made in this tab, shown so that it can be copied, and gone after connecting.
  $('#make-secret').addEventListener('click', () => {
    const field = $('#out-form input[name=signing_secret]');
    field.type = 'text';
    field.value = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
    field.focus();
    field.select();
    say('#console-status', 'Copy this secret to your server, then connect. It is not shown again.');
  });
  $('#out-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (signedNow && !f.get('signing_secret') && !confirm('Connect without a signing secret? Calls will no longer carry a signature that your server can check, so it may refuse them.')) return;
    try {
      await api('POST', '/integrations/connections', { kind: 'automation_webhook', provider: f.get('provider'), from: 'LydiaCRM Developers', config: { url: f.get('url'), signing_secret: f.get('signing_secret') || '' } });
      e.target.reset(); $('#out-form input[name=signing_secret]').type = 'password'; say('#console-status', 'Endpoint connected.'); loadOutgoing(); loadActivity();
    } catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  });
  $('#out-disconnect').addEventListener('click', async () => {
    if (!confirm('Disconnect the outgoing endpoint? “Connected-app request” steps will stop delivering, and “Send a webhook” calls will no longer be signed with your secret, so a server that checks them may refuse them.')) return;
    try { await api('DELETE', '/integrations/connections/automation_webhook'); say('#console-status', 'Endpoint disconnected.'); loadOutgoing(); loadActivity(); }
    catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  });
  // ---------------------------------------------------------------- changes
  const CHANGES = { key_created: 'Created a key', key_rotated: 'Rotated a key', key_revoked: 'Revoked a key', incoming_created: 'Created an incoming webhook', incoming_deleted: 'Deleted an incoming webhook', endpoint_connected: 'Connected the outgoing endpoint', endpoint_disconnected: 'Disconnected the outgoing endpoint', beta_on: 'Opted in to Beta', beta_off: 'Opted out of Beta', beta_key_created: 'Created a Beta key', beta_key_rotated: 'Rotated a Beta key', beta_key_revoked: 'Revoked a Beta key' };
  async function loadActivity() {
    try {
      const list = await api('GET', '/developer/activity');
      fillRows('#activity-table', list.map((d) => el('tr', {}, el('td', {}, when(d.occurred_at)), el('td', {}, d.actor || 'Unknown'), el('td', {}, CHANGES[d.action] || d.action), el('td', {}, d.subject))));
      if (!list.length) $('#activity-table tbody').append(el('tr', {}, el('td', { colspan: 4 }, 'No changes recorded yet.')));
      return true;
    } catch (err) { if (!stale(err)) say('#console-status', readableError(err), true); }
  }
  $('#activity-refresh').addEventListener('click', async () => { say('#console-status', 'Refreshing…'); if (await loadActivity()) say('#console-status', 'The list of changes is up to date.'); });

  // Keep the static forms inert until every handler has been installed.
  $('#signin-form button').disabled = false;
  $('#mfa-form button').disabled = false;
})();
