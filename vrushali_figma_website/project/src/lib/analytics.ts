type AnalyticsValue = string | number | boolean | undefined;

export type AnalyticsProperties = Record<string, AnalyticsValue>;
type ConsentState = 'granted' | 'denied' | 'unknown';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
  }
}

const CONSENT_KEY = 'rayen:analytics-consent';
const GA_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim() || '';
const GTM_ID = (import.meta.env.VITE_GTM_ID as string | undefined)?.trim() || '';
let initialized = false;

export function analyticsConfigured() {
  return Boolean(GA_ID || GTM_ID);
}

export function getAnalyticsConsent(): ConsentState {
  if (typeof window === 'undefined') return 'unknown';
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : 'unknown';
  } catch {
    return 'unknown';
  }
}

function appendScript(src: string, id: string) {
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

function initProvider() {
  if (!analyticsConfigured() || initialized) return;
  if (getAnalyticsConsent() !== 'granted') return;
  initialized = true;

  window.dataLayer = window.dataLayer || [];

  if (GA_ID) {
    window.gtag =
      window.gtag ||
      function gtag() {
        // Google Tag Manager/gtag expects the arguments object itself.
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer?.push(arguments as unknown as Record<string, unknown>);
      };
    appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`, 'rayen-ga4');
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { send_page_view: false });
    return;
  }

  if (GTM_ID) {
    appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`, 'rayen-gtm');
  }
}

/** Call once on app start; loads analytics only if consent was already granted. */
export function initAnalytics() {
  initProvider();
}

export function setAnalyticsConsent(granted: boolean) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_KEY, granted ? 'granted' : 'denied');
  } catch {
    // Storage may be unavailable in private modes; the choice still applies this session.
  }
  if (granted) {
    initProvider();
    trackPageView(window.location.pathname + window.location.search);
  }
}

/** Show the consent banner again after a visitor changes their mind. */
export function resetAnalyticsConsent() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // ignore
  }
}

export function trackPageView(path: string) {
  if (getAnalyticsConsent() !== 'granted') return;
  initProvider();
  const pageLocation = window.location.href;
  if (GA_ID && window.gtag) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_location: pageLocation,
      page_title: document.title,
    });
  } else if (window.dataLayer) {
    window.dataLayer.push({
      event: 'page_view',
      page_path: path,
      page_location: pageLocation,
      page_title: document.title,
    });
  }
}

export function track(event: string, properties: AnalyticsProperties = {}) {
  if (typeof window === 'undefined') return;
  const payload = { event, ...properties };

  // Local event for tests/integrations; no network collection until consent.
  try {
    window.dispatchEvent(new CustomEvent('rayen:analytics', { detail: payload }));
  } catch {
    // ignore
  }

  if (getAnalyticsConsent() !== 'granted') return;
  initProvider();

  try {
    if (GA_ID && window.gtag) {
      window.gtag('event', event, properties);
    } else if (window.dataLayer) {
      window.dataLayer.push(payload);
    }
  } catch {
    // Analytics must never break the page.
  }
}
