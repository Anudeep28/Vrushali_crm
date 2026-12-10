/**
 * One-off NFC admin UI QA through the Chrome DevTools Protocol.
 * Logs in, creates a temporary card through the real API, captures the list,
 * detail and editor screens, checks overflow/console errors and removes the card.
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
  return result?.result?.value;
}

async function waitForSelector(send, selector, timeout = 15_000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(send, `Boolean(document.querySelector(${JSON.stringify(selector)}))`)) return true;
    await sleep(120);
  }
  throw new Error(`Timed out waiting for ${selector}`);
}

async function screenshot(send, name) {
  const contentHeight = await evaluate(send, 'Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)');
  const viewport = await evaluate(send, '({ width: innerWidth, height: innerHeight })');
  await send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: Math.min(Math.max(contentHeight, viewport.height), 14000),
    deviceScaleFactor: 1,
    mobile: viewport.width < 600
  });
  await sleep(250);
  const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await fs.writeFile(path.join(OUT, `${name}.png`), Buffer.from(shot.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: viewport.width < 600
  });
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const { socket, send, consoleErrors, pageErrors } = await connect();
  const problems = [];
  let createdId = null;
  try {
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
    await send('Network.clearBrowserCookies');
    await send('Page.navigate', { url: `${BASE}/login` });
    await waitForSelector(send, '#auth-form');
    await sleep(500);

    const backLinks = await evaluate(
      send,
      `Array.from(document.querySelectorAll('[data-website-link]')).map((node) => ({ tag: node.tagName, text: node.textContent.trim(), href: node.href }))`
    );
    if (!backLinks.length) problems.push('login: no element marked data-website-link');
    if (!backLinks.some((link) => link.href.includes(':5173') || link.href.endsWith('/'))) {
      problems.push(`login: unexpected back-link hrefs ${JSON.stringify(backLinks)}`);
    }
    await screenshot(send, 'login-desktop');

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
        return { status: response.status, body: await response.json() };
      })()`
    );
    if (login?.status !== 200) throw new Error(`Login failed: ${JSON.stringify(login)}`);

    const created = await evaluate(
      send,
      `(async () => {
        const csrf = decodeURIComponent((document.cookie.match(/(?:^|;\\s*)vc_csrf=([^;]+)/) || [,''])[1]);
        const response = await fetch('/api/nfc/cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
          body: JSON.stringify({
            label: 'QA — Rayen visiting card',
            status: 'active',
            card_type: 'NTAG215',
            profile: {
              display_name: 'Vrushali Lawande',
              designation: 'Founder',
              company: 'Rayen Media',
              phone: '+91 98765 43210',
              email: 'hello@rayenmedia.com',
              website: 'rayenmedia.com',
              instagram: 'instagram.com/rayenmedia',
              bio: 'Brand stories, campaigns and digital experiences for growing businesses.'
            }
          })
        });
        return { status: response.status, body: await response.json() };
      })()`
    );
    if (created?.status !== 201) throw new Error(`Card create failed: ${JSON.stringify(created)}`);
    createdId = created.body.card.id;
    const token = created.body.card.token;

    // Public card page, as a real tap would open it.
    await send('Page.navigate', { url: `${BASE}/c/${token}` });
    await waitForSelector(send, '.nfc-page');
    await sleep(400);
    await screenshot(send, 'public-card-desktop');

    // Admin list.
    await send('Page.navigate', { url: `${BASE}/app#/nfc` });
    await waitForSelector(send, '.nfc-page');
    await sleep(500);
    const listCheck = await evaluate(
      send,
      `({
        cards: document.querySelectorAll('.nfc-table tbody tr').length,
        hasTitle: document.body.textContent.includes('NFC cards'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      })`
    );
    if (listCheck.cards !== 1) problems.push(`list: expected 1 card row, got ${listCheck.cards}`);
    if (listCheck.overflow > 2) problems.push(`list desktop: horizontal overflow ${listCheck.overflow}px`);
    await screenshot(send, 'admin-list-desktop');

    // Open the card editor from the list.
    await evaluate(send, `document.querySelector('.page-intro-actions [data-new-card], .nfc-toolbar [data-new-card]')?.click()`);
    await waitForSelector(send, '.modal');
    await sleep(450);
    const modalCheck = await evaluate(
      send,
      `({
        title: document.querySelector('.modal-head h2')?.textContent,
        fields: document.querySelectorAll('.modal [data-profile]').length,
        clientOptions: document.querySelectorAll('.modal #nfc-card-client option').length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      })`
    );
    if (!modalCheck.title?.includes('New NFC card')) problems.push('editor: title missing');
    if (modalCheck.fields < 13) problems.push(`editor: expected at least 13 profile fields, got ${modalCheck.fields}`);
    if (modalCheck.overflow > 2) problems.push(`editor: horizontal overflow ${modalCheck.overflow}px`);
    await screenshot(send, 'admin-create-modal');
    await evaluate(send, `document.querySelector('.modal [data-modal-close]')?.click()`);
    await sleep(250);

    // Detail view.
    await send('Page.navigate', { url: `${BASE}/app#/nfc/${createdId}` });
    await waitForSelector(send, '.nfc-detail-page');
    await sleep(450);
    const detailCheck = await evaluate(
      send,
      `({
        taps: document.body.textContent.includes('Tap activity'),
        leads: document.body.textContent.includes('Leads from this card'),
        urlRows: document.querySelectorAll('.nfc-copy-row').length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      })`
    );
    if (!detailCheck.taps || !detailCheck.leads) problems.push('detail: missing leads or tap panels');
    if (detailCheck.overflow > 2) problems.push(`detail desktop: horizontal overflow ${detailCheck.overflow}px`);
    await screenshot(send, 'admin-detail-desktop');

    // Encode modal.
    await evaluate(send, `document.querySelector('[data-write-tag]')?.click()`);
    await waitForSelector(send, '.modal');
    await sleep(400);
    await screenshot(send, 'admin-encode-modal');
    await evaluate(send, `document.querySelector('.modal [data-modal-close]')?.click()`);
    await sleep(250);

    // Mobile list + detail.
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url: `${BASE}/app#/nfc` });
    await waitForSelector(send, '.nfc-page');
    await sleep(450);
    const mobileOverflow = await evaluate(send, 'document.documentElement.scrollWidth - document.documentElement.clientWidth');
    if (mobileOverflow > 2) problems.push(`list mobile: horizontal overflow ${mobileOverflow}px`);
    await screenshot(send, 'admin-list-mobile');

    await send('Page.navigate', { url: `${BASE}/app#/nfc/${createdId}` });
    await waitForSelector(send, '.nfc-detail-page');
    await sleep(450);
    const mobileDetailOverflow = await evaluate(send, 'document.documentElement.scrollWidth - document.documentElement.clientWidth');
    if (mobileDetailOverflow > 2) problems.push(`detail mobile: horizontal overflow ${mobileDetailOverflow}px`);
    await screenshot(send, 'admin-detail-mobile');
    await send('Emulation.clearDeviceMetricsOverride');

    for (const message of [...new Set(consoleErrors)]) problems.push(`console: ${message}`);
    for (const message of [...new Set(pageErrors)]) problems.push(`pageerror: ${message}`);

    await fs.writeFile(path.join(OUT, 'report.json'), JSON.stringify({ backLinks, createdId, problems }, null, 2));
    console.log(`Screenshots written to ${OUT}`);
    console.log('Back links:', JSON.stringify(backLinks));
    if (problems.length) {
      console.log('Problems:');
      for (const problem of problems) console.log(` - ${problem}`);
      process.exitCode = 1;
    } else {
      console.log('No UI problems detected.');
    }
  } finally {
    // Remove the temporary card created for screenshots.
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
  console.error('NFC UI QA failed:', error.message);
  process.exitCode = 1;
});
