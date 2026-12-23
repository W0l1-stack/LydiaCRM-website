// LydiaCRM Developers: signed-in API key and webhook console.
//
// Security model:
// - The API host is chosen from a fixed list below, never from the page
//   address, so a crafted link cannot send a password elsewhere.
// - The LydiaCRM API allows this site's origin WITHOUT credentials and only on
//   the sign-in, key, webhook, branch and Beta control-plane paths. No cookie
//   crosses; the short-lived access token from sign-in lives in this tab's
//   memory only and is never stored, logged or put in a URL.
// - A new key's secret is shown once and cleared from the page on request.
(() => {
  'use strict';

  const ENVIRONMENTS = {
    production: { label: 'Your LydiaCRM workspace', api: 'https://lydiacrm.duckdns.org/api/v1', beta: false },
    // Filled in once the isolated Beta sandbox has its HTTPS address.
    sandbox: { label: 'Beta sandbox', api: '', beta: true },
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const state = { env: null, token: null, me: null, betaOps: [], enrollment: null, branches: [] };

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
  const when = (iso) => (iso ? new Date(iso).toLocaleString() : '—');
  const say = (id, msg, bad = false) => { const n = $(id); n.textContent = msg; n.classList.toggle('bad', bad); };

  async function api(method, path, body, { auth = true } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) headers.Authorization = `Bearer ${state.token}`;
    const res = await fetch(state.env.api + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
    let json = null;
    try { json = await res.json(); } catch { /* empty */ }
    if (res.status === 401 && auth) { signOut('Your sign-in ended. Please sign in again.'); throw new Error('signed out'); }
    if (!res.ok) throw new Error(json?.error?.message || `Request failed (${res.status})`);
    return json?.data;
  }

  // ---------------------------------------------------------------- sign-in
  let pendingChallenge = null;
  function signedIn(tokens) {
    state.token = tokens.access_token; // the refresh token is deliberately dropped
    $('#signin-form').reset();
    $('#mfa-form').hidden = true;
    loadConsole();
  }

  $('#signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    state.env = ENVIRONMENTS[form.get('env')];
    if (!state.env?.api) { say('#signin-status', 'The Beta sandbox address is not published yet.', true); return; }
    say('#signin-status', 'Signing in…');
    try {
      const data = await api('POST', '/auth/login', { email: form.get('email'), password: form.get('password') }, { auth: false });
      if (data?.mfa) {
        if (data.mfa.step !== 'verify') { say('#signin-status', 'Finish setting up two-step sign-in in the LydiaCRM app first, then sign in here.', true); return; }
        pendingChallenge = data.mfa.challenge;
        $('#mfa-form').hidden = false;
        $('#mfa-form input').focus();
        say('#signin-status', 'Enter the code from your authenticator app.');
        return;
      }
      signedIn(data.tokens);
    } catch (err) { say('#signin-status', err.message, true); }
  });

  $('#mfa-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await api('POST', '/auth/mfa/verify', { challenge: pendingChallenge, code: new FormData(e.target).get('code') }, { auth: false });
      pendingChallenge = null;
      e.target.reset();
      signedIn(data.tokens);
    } catch (err) { say('#signin-status', err.message, true); }
  });

  function signOut(msg = '') {
    state.token = null; state.me = null; pendingChallenge = null;
    hideSecret();
    $('#console').hidden = true;
    $('#signin').hidden = false;
    say('#signin-status', msg);
  }
  $('#signout').addEventListener('click', () => signOut('Signed out.'));

  // ---------------------------------------------------------------- console
  async function loadConsole() {
    try {
      state.me = await api('GET', '/me');
    } catch (err) { say('#signin-status', err.message, true); return; }
    const role = state.me?.role;
    if (role !== 'owner' && role !== 'admin') {
      signOut('Only a workspace owner or admin can manage keys and webhooks.');
      return;
    }
    $('#signin').hidden = true;
    $('#console').hidden = false;
    $('#who').textContent = `${state.me.email} · ${role} · ${state.env.label}`;
    $('#beta-kind').hidden = !state.env.beta;
    $('#beta-enrollment').hidden = !state.env.beta;
    $('#beta-events').hidden = !state.env.beta;
    await Promise.all([loadKeys(), loadHooks(), loadOutgoing()]);
  }

  // Tabs
  $$('[role=tab]').forEach((tab) => tab.addEventListener('click', () => {
    $$('[role=tab]').forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
  }));

  // ---------------------------------------------------------------- keys
  async function loadKeys() {
    const rows = [];
    try {
      const keys = await api('GET', '/api-keys');
      for (const k of keys) rows.push({ ...k, type: 'Quick Start', access: (k.scopes || []).join(', '), active: !k.revoked_at && (!k.expires_at || new Date(k.expires_at) > new Date()), beta: false });
      if (state.env.beta) {
        const beta = await api('GET', '/developer/beta');
        state.betaOps = beta.operations; state.enrollment = beta.enrollment;
        state.branches = await api('GET', '/branches').catch(() => []);
        renderBetaControls();
        for (const k of beta.keys) rows.push({ ...k, type: 'Beta sandbox', access: `${k.operations.length} operation${k.operations.length === 1 ? '' : 's'} · until ${when(k.expires_at)}`, beta: true });
        loadEvents();
      }
    } catch (err) { say('#console-status', err.message, true); }
    const body = $('#keys-table tbody');
    body.replaceChildren(...rows.map((k) => el('tr', {},
      el('td', {}, k.name), el('td', {}, k.type), el('td', {}, el('code', {}, k.key_prefix + '…')), el('td', {}, k.access),
      el('td', {}, when(k.last_used_at)), el('td', {}, k.active ? 'Active' : k.revoked_at ? 'Revoked' : 'Inactive'),
      el('td', {},
        k.beta && k.active ? el('button', { type: 'button', class: 'quiet', onclick: () => rotate(k) }, 'Rotate') : '',
        k.active ? el('button', { type: 'button', class: 'danger', onclick: () => revoke(k) }, 'Revoke') : ''),
    )));
    if (!rows.length) body.append(el('tr', {}, el('td', { colspan: 7 }, 'No keys yet.')));
  }

  function renderBetaControls() {
    const en = state.enrollment;
    const branchBoxes = (name, selected) => state.branches.map((b) => el('label', {}, el('input', { type: 'checkbox', name, value: b.id, checked: selected.includes(b.id) }), ` ${b.name}`));
    $('#enroll-branches').replaceChildren(el('p', {}, en.enabled ? 'This workspace is opted in.' : 'This workspace is not opted in.'), ...branchBoxes('enroll-branch', en.branch_ids || []));
    $('#beta-enroll-note').textContent = en.enabled ? 'Beta keys reach only the operations and branches you choose here, and stop when you opt out.' : 'Opt this sandbox workspace in below before creating a Beta key.';
    const legend = $('#beta-branches legend');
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
    const branch_ids = $$('#enroll-branches input:checked').map((i) => i.value);
    try { await api('PUT', '/developer/beta/enrollment', { enabled: true, branch_ids }); say('#console-status', 'Opted in. Create a Beta key below.'); loadKeys(); }
    catch (err) { say('#console-status', err.message, true); }
  });
  $('#enroll-off').addEventListener('click', async () => {
    if (!confirm('Opt out of Beta? Every Beta key for this workspace stops on its next request.')) return;
    try { await api('PUT', '/developer/beta/enrollment', { enabled: false, branch_ids: [] }); say('#console-status', 'Opted out. Beta keys no longer work.'); loadKeys(); }
    catch (err) { say('#console-status', err.message, true); }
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
    } catch (err) { say('#console-status', err.message, true); }
  });

  async function revoke(k) {
    if (!confirm(`Revoke “${k.name}”? Anything using it stops working at once.`)) return;
    try { await api('DELETE', k.beta ? `/developer/beta/keys/${k.id}` : `/api-keys/${k.id}`); say('#console-status', `Revoked ${k.name}.`); loadKeys(); }
    catch (err) { say('#console-status', err.message, true); }
  }
  async function rotate(k) {
    if (!confirm(`Rotate “${k.name}”? The old key stops now and a new one is shown once.`)) return;
    try { const key = await api('POST', `/developer/beta/keys/${k.id}/rotate`, { expires_in_hours: 168 }); showSecret(key.secret); loadKeys(); }
    catch (err) { say('#console-status', err.message, true); }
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
      $('#beta-events tbody').replaceChildren(...events.slice(0, 50).map((ev) => el('tr', {}, el('td', {}, when(ev.occurred_at)), el('td', {}, ev.operation_id || '—'), el('td', {}, ev.outcome), el('td', {}, ev.reason), el('td', {}, ev.request_id || ''))));
    } catch { /* events are optional */ }
  }

  // ---------------------------------------------------------------- incoming
  async function loadHooks() {
    try {
      const hooks = await api('GET', '/webhooks/inbound');
      const origin = new URL(state.env.api).origin;
      $('#hooks-table tbody').replaceChildren(...hooks.map((h) => el('tr', {},
        el('td', {}, h.name), el('td', {}, el('code', {}, origin + h.url)), el('td', {}, h.received_count), el('td', {}, when(h.last_received_at)),
        el('td', {}, el('button', { type: 'button', class: 'quiet', onclick: () => loadDeliveries(h) }, 'History'), el('button', { type: 'button', class: 'danger', onclick: () => deleteHook(h) }, 'Delete')))));
      if (!hooks.length) $('#hooks-table tbody').append(el('tr', {}, el('td', { colspan: 5 }, 'No incoming webhooks yet.')));
    } catch (err) { say('#console-status', err.message, true); }
  }
  $('#hook-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('POST', '/webhooks/inbound', { name: new FormData(e.target).get('name') || 'Incoming webhook' }); e.target.reset(); loadHooks(); }
    catch (err) { say('#console-status', err.message, true); }
  });
  async function deleteHook(h) {
    if (!confirm(`Delete “${h.name}”? Anything posting to it stops working at once.`)) return;
    try { await api('DELETE', `/webhooks/inbound/${h.id}`); loadHooks(); $('#deliveries').hidden = true; }
    catch (err) { say('#console-status', err.message, true); }
  }
  async function loadDeliveries(h) {
    try {
      const list = await api('GET', `/webhooks/inbound/${h.id}/deliveries`);
      $('#deliveries-title').textContent = `Delivery history: ${h.name}`;
      $('#deliveries tbody').replaceChildren(...list.map((d) => el('tr', {}, el('td', {}, when(d.received_at)), el('td', {}, `${d.payload_bytes} bytes`), el('td', {}, d.has_idempotency_key ? 'Yes' : 'No'), el('td', {}, d.contact_id ? 'Yes' : 'No'))));
      if (!list.length) $('#deliveries tbody').append(el('tr', {}, el('td', { colspan: 4 }, 'Nothing received yet.')));
      $('#deliveries').hidden = false;
    } catch (err) { say('#console-status', err.message, true); }
  }

  // ---------------------------------------------------------------- outgoing
  async function loadOutgoing() {
    try {
      const conns = await api('GET', '/integrations/connections');
      const hook = conns.find((c) => c.kind === 'automation_webhook');
      $('#out-status').textContent = hook ? `Connected (${hook.provider.replace('_webhook', '')}${hook.from ? ', ' + hook.from : ''}).` : 'No endpoint connected.';
      $('#out-disconnect').hidden = !hook;
      const list = await api('GET', '/webhooks/outbound/deliveries');
      $('#out-table tbody').replaceChildren(...list.map((d) => el('tr', {}, el('td', {}, when(d.occurred_at)), el('td', {}, d.status), el('td', {}, d.automation_name || '—'), el('td', {}, d.detail || ''))));
      if (!list.length) $('#out-table tbody').append(el('tr', {}, el('td', { colspan: 4 }, 'No deliveries yet.')));
    } catch (err) { say('#console-status', err.message, true); }
  }
  $('#out-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await api('POST', '/integrations/connections', { kind: 'automation_webhook', provider: f.get('provider'), from: 'LydiaCRM Developers', config: { url: f.get('url'), signing_secret: f.get('signing_secret') || '' } });
      e.target.reset(); say('#console-status', 'Endpoint connected.'); loadOutgoing();
    } catch (err) { say('#console-status', err.message, true); }
  });
  $('#out-disconnect').addEventListener('click', async () => {
    if (!confirm('Disconnect the outgoing endpoint? “Send webhook” steps will stop delivering.')) return;
    try { await api('DELETE', '/integrations/connections/automation_webhook'); loadOutgoing(); }
    catch (err) { say('#console-status', err.message, true); }
  });
})();
