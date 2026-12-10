import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/**
 * Server-side entry used only by the build-time prerender step.
 * The public site is still a normal client-rendered SPA; this function lets the
 * build write real page HTML for crawlers and social previews.
 */
export async function render(routePath: string) {
  const origin = 'http://localhost:5173';
  const location = new URL(routePath, origin);
  const noop = () => {};
  const storage = {
    getItem: () => null,
    setItem: noop,
    removeItem: noop,
    clear: noop,
    key: () => null,
    length: 0,
  };

  const globals = globalThis as unknown as Record<string, unknown>;
  globals.window = {
    location,
    innerWidth: 1440,
    innerHeight: 900,
    scrollTo: noop,
    scroll: noop,
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: () => true,
    history: { pushState: noop, replaceState: noop, state: null },
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
    localStorage: storage,
    sessionStorage: storage,
  };
  globals.navigator ??= { userAgent: 'node-prerender' };
  globals.document ??= {
    createElement: () => ({ setAttribute: noop, appendChild: noop }),
    querySelector: () => null,
    head: { appendChild: noop, querySelector: () => null },
  };

  const { default: App } = await import('./App');
  return renderToStaticMarkup(createElement(App));
}
