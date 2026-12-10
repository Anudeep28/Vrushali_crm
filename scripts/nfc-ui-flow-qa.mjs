/**
 * End-to-end UI flow QA for the NFC admin screens: create → mark written →
 * edit → revoke. Uses the real login, API and database, then removes the card.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import config from '../server/config.js';
import { query, closePool } from '../server/db.js';

const BASE = `http://127.0.0.1:${config.port}`;
const DEBUG = process.env.CHROME_DEBUG_URL || 'http://127.0.0.1:9222';
const OUT = path.resolve(config.root, '.dsh-review/nfc-shots');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connect() {
  const list = await fetch(`${DEBUG}/json/list`).then((response) => response.json());
  const page = list.find((target) => target.type === 'page');
  if (!page) throw new Error('No Chrome page target found.');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  const consoleErrors = [];
  const pageErrors = [];
  socket.addEventListener('message', (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    if (message.id) {
      const entry = pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);
      if (message.error) entry.reject(new Error(`${message.error.message} (${message.error.code})`));
      else entry.resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params?.exceptionDetails;
      pageErrors.push(details?.exception?.description || details?.text || 'Unknown page error');
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params?.type === 'error') {
      consoleErrors.push(
        (message.params.args || []).map((arg) => arg.value ?? arg.description ?? '').filter(Boolean).join(' ')
      );
    }
  });
  const send = (method, params = {}, timeout = 30_000) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeout);
      pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        }
      });
      socket.send(JSON.stringify({ id, method, params }));
    });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  return { socket, send, consoleErrors, pageErrors };
}

async function evaluate(send, expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result?.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result?.result?.value;
}

async function waitFor(send, expression, label, timeout = 15_000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(send, expression)) return true;
    await sleep(120);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function apiJson(send, pathname) {
  return evaluate(send, `fetch(${JSON.stringify(pathname)}).then((response) => response.json())`);
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const { socket, send, consoleErrors, pageErrors } = await connect();
  const checks = [];
  const problems = [];
  let createdId = null;
  try {
    await send('Network.clearBrowserCookies');
    await send('Page.navigate', { url: `${BASE}/login` });
    await waitFor(send, `Boolean(document.querySelector('#auth-form'))`, 'login form');
    await sleep(400);

    const email = config.admin.email || 'vrushali@vrushalidigital.in';
    const password = config.admin.password || '';
    const login = await evaluate(
      send,
      `(async () => {
        await fetch('/api/auth/session');
        const match = document.cookie.match(/(?:^|;\\s*)vc_csrf=([^;]+)/);
        const csrf = match ? decodeURIComponent(match[1]) : '';
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
          body: JSON.stringify({ email: ${JSON.stringify(email)}, password: ${JSON.stringify(password)} })
        });
        return { status: response.status };
      })()`
    );
    if (login?.status !== 200) throw new Error(`Login failed: ${JSON.stringify(login)}`);

    // Create a card through the actual editor.
    await send('Page.navigate', { url: `${BASE}/app#/nfc` });
    await waitFor(send, `Boolean(document.querySelector('.nfc-page'))`, 'NFC list');
    await sleep(350);
    await evaluate(send, `document.querySelector('.page-intro-actions [data-new-card]')?.click()`);
    await waitFor(send, `Boolean(document.querySelector('.modal #nfc-card-label'))`, 'card editor');
    await evaluate(
      send,
      `(() => {
        const set = (selector, value) => { const node = document.querySelector(selector); if (node) node.value = value; };
        set('#nfc-card-label', 'UI flow card');
        set('#nfc-profile-display_name', 'Flow Tester');
        set('#nfc-profile-phone', '+91 90000 11111');
        document.querySelector('.modal [data-save]')?.click();
      })()`
    );
    await waitFor(send, `location.hash.startsWith('#/nfc/')`, 'detail route after create');
    await waitFor(send, `Boolean(document.querySelector('.nfc-detail-page'))`, 'detail page after create');
    await sleep(500);
    createdId = await evaluate(send, `location.hash.split('/').pop()`);
    const created = await apiJson(send, `/api/nfc/cards/${createdId}`);
    checks.push({ step: 'create', status: created.card.status, label: created.card.label, name: created.card.profile.display_name });
    if (created.card.label !== 'UI flow card') problems.push('create: label not saved');
    if (created.card.profile?.display_name !== 'Flow Tester') problems.push('create: profile name not saved');
    if (created.card.status !== 'draft') problems.push(`create: expected draft, got ${created.card.status}`);

    // Mark the draft card as written; it should become active.
    await evaluate(send, `document.querySelector('[data-write-tag]')?.click()`);
    await waitFor(send, `Boolean(document.querySelector('.modal [data-mark-written]'))`, 'encode modal');
    await evaluate(send, `document.querySelector('.modal [data-mark-written]')?.click()`);
    await waitFor(send, `!document.querySelector('.modal')`, 'encode modal close');
    await sleep(700);
    const written = await apiJson(send, `/api/nfc/cards/${createdId}`);
    checks.push({ step: 'mark-written', status: written.card.status, encoded: Boolean(written.card.encoded_at) });
    if (written.card.status !== 'active') problems.push('mark-written: draft card did not activate');
    if (!written.card.encoded_at) problems.push('mark-written: encoded_at not set');

    // Edit the label from the detail page.
    await evaluate(send, `document.querySelector('[data-edit-card]')?.click()`);
    await waitFor(send, `Boolean(document.querySelector('.modal #nfc-card-label'))`, 'edit modal');
    await evaluate(
      send,
      `(() => {
        const label = document.querySelector('#nfc-card-label');
        if (label) label.value = 'UI flow card edited';
        document.querySelector('.modal [data-save]')?.click();
      })()`
    );
    await waitFor(send, `!document.querySelector('.modal')`, 'edit modal close');
    await sleep(700);
    const editedHeading = await evaluate(send, `document.querySelector('.nfc-hero-copy h2')?.textContent || ''`);
    checks.push({ step: 'edit', heading: editedHeading });
    if (editedHeading !== 'UI flow card edited') problems.push(`edit: heading is ${editedHeading}`);

    // Revoke and check the public page becomes unavailable.
    await evaluate(send, `document.querySelector('[data-set-status="revoked"]')?.click()`);
    await waitFor(send, `Boolean(document.querySelector('.modal [data-confirm]'))`, 'revoke confirm');
    await evaluate(send, `document.querySelector('.modal [data-confirm]')?.click()`);
    await waitFor(send, `!document.querySelector('.modal')`, 'revoke confirm close');
    await sleep(700);
    const revoked = await apiJson(send, `/api/nfc/cards/${createdId}`);
    checks.push({ step: 'revoke', status: revoked.card.status });
    if (revoked.card.status !== 'revoked') problems.push('revoke: status not updated');

    await send('Page.navigate', { url: `${BASE}/c/${revoked.card.token}` });
    await waitFor(send, `Boolean(document.querySelector('.nfc-inactive'))`, 'inactive public page');
    const inactive = await evaluate(send, `({ heading: document.querySelector('.nfc-inactive h1')?.textContent || '' })`);
    checks.push({ step: 'public-inactive', ...inactive });
    if (!inactive.heading.includes('isn’t active')) problems.push('public: revoked card did not show unavailable page');

    for (const message of [...new Set(consoleErrors)]) problems.push(`console: ${message}`);
    for (const message of [...new Set(pageErrors)]) problems.push(`pageerror: ${message}`);

    await fs.writeFile(path.join(OUT, 'flow-report.json'), JSON.stringify({ checks, problems }, null, 2));
    console.log('Checks:', JSON.stringify(checks));
    if (problems.length) {
      console.log('Problems:');
      for (const problem of problems) console.log(` - ${problem}`);
      process.exitCode = 1;
    } else {
      console.log('NFC UI flow passed.');
    }
  } finally {
    if (createdId) {
      try {
        await query('DELETE FROM nfc_cards WHERE id = $1', [createdId]);
      } catch {
        /* best-effort cleanup */
      }
    }
    await closePool().catch(() => {});
    socket.close();
  }
}

main().catch((error) => {
  console.error('NFC UI flow QA failed:', error.message);
  process.exitCode = 1;
});
