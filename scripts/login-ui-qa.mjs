/**
 * Checks the login-page logo/back links and the real sign-in form.
 */
import config from '../server/config.js';

const BASE = `http://127.0.0.1:${config.port}`;
const DEBUG = process.env.CHROME_DEBUG_URL || 'http://127.0.0.1:9222';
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
  const errors = [];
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
      if (message.error) entry.reject(new Error(message.error.message));
      else entry.resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params?.exceptionDetails?.exception?.description || message.params?.exceptionDetails?.text);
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
  return { socket, send, errors };
}

async function evaluate(send, expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result?.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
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

async function main() {
  const { socket, send, errors } = await connect();
  const checks = [];
  const problems = [];
  try {
    await send('Network.clearBrowserCookies');
    await send('Page.navigate', { url: `${BASE}/login` });
    await waitFor(send, `Boolean(document.querySelector('#auth-form'))`, 'login form');
    await sleep(400);

    const logoHref = await evaluate(send, `document.querySelector('.auth-logo-link')?.href || ''`);
    checks.push({ logoHref });
    if (!logoHref.includes(':5173')) problems.push(`logo link is ${logoHref}`);

    const backHref = await evaluate(send, `document.querySelector('.auth-back-link')?.href || ''`);
    checks.push({ backHref });
    if (!backHref.includes(':5173')) problems.push(`back link is ${backHref}`);

    await evaluate(send, `document.querySelector('.auth-logo-link')?.click()`);
    await waitFor(send, `location.port === '5173'`, 'website after logo click');
    checks.push({ logoClickUrl: await evaluate(send, 'location.href') });

    await send('Page.navigate', { url: `${BASE}/login` });
    await waitFor(send, `Boolean(document.querySelector('#auth-form'))`, 'login form again');
    await sleep(300);
    const email = config.admin.email || 'vrushali@vrushalidigital.in';
    const password = config.admin.password || '';
    await evaluate(
      send,
      `(() => {
        document.querySelector('#auth-email').value = ${JSON.stringify(email)};
        document.querySelector('#auth-password').value = ${JSON.stringify(password)};
        document.querySelector('#auth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      })()`
    );
    await waitFor(send, `location.pathname === '/app' || document.querySelector('.app-shell') !== null`, 'CRM workspace after login', 20_000);
    await sleep(600);
    const shell = await evaluate(
      send,
      `({
        url: location.href,
        hasView: Boolean(document.querySelector('#view .page, #view .dashboard-page')),
        title: document.title
      })`
    );
    checks.push({ formLogin: shell });
    if (!shell.hasView) problems.push('form login: workspace view did not render');

    if (errors.length) problems.push(...errors.map((error) => `pageerror: ${error}`));
    console.log('Checks:', JSON.stringify(checks));
    if (problems.length) {
      console.log('Problems:');
      for (const problem of problems) console.log(` - ${problem}`);
      process.exitCode = 1;
    } else {
      console.log('Login links and form passed.');
    }
  } finally {
    socket.close();
  }
}

main().catch((error) => {
  console.error('Login QA failed:', error.message);
  process.exitCode = 1;
});
