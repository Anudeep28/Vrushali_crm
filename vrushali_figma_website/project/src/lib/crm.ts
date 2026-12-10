/**
 * Where the separate Vrushali CRM lives.
 *
 * Set VITE_CRM_URL when the CRM is on a different host/domain, for example
 * VITE_CRM_URL=https://crm.example.com/login. When it is not set we assume the
 * CRM runs on the same machine as the website on port 3000, which is how it is
 * hosted for local/LAN use (the website on :5173, CRM on :3000).
 */
export function getCrmLoginUrl() {
  const configured = (import.meta.env.VITE_CRM_URL as string | undefined)?.trim();
  if (configured) return configured;

  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    url.port = '3000';
    url.pathname = '/login';
    url.search = '';
    url.hash = '';
    return url.toString();
  }

  return 'http://localhost:3000/login';
}

/** Where the website sends a copy of each enquiry for the CRM's Leads inbox. */
export function getCrmLeadEndpoint() {
  const configured = (import.meta.env.VITE_CRM_LEAD_ENDPOINT as string | undefined)?.trim();
  if (configured) return configured;

  if (typeof window !== 'undefined') {
    const url = new URL(getCrmLoginUrl());
    url.pathname = '/api/public/website-lead';
    url.search = '';
    url.hash = '';
    return url.toString();
  }

  return '';
}

export type CrmLead = {
  fullName: string;
  mobile: string;
  email: string;
  message: string;
  service: string;
  pageUrl: string;
  utm: Record<string, string>;
  /** Generated once per submission so retries cannot create duplicate CRM rows. */
  clientLeadId?: string;
};

type OutboxEntry = {
  clientLeadId: string;
  lead: CrmLead;
  queuedAt: number;
  attempts: number;
};

type PostResult = 'sent' | 'retry' | 'drop';

const OUTBOX_KEY = 'rayen:crm-lead-outbox:v1';
const OUTBOX_LIMIT = 25;
const OUTBOX_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8_000;
const RETRY_DELAYS_MS = [5_000, 20_000, 60_000, 5 * 60_000];

let flushing: Promise<void> | null = null;
let retryTimer: number | undefined;

function makeClientLeadId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function readOutbox(): OutboxEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OUTBOX_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is OutboxEntry => {
      if (!entry || typeof entry !== 'object') return false;
      const candidate = entry as Partial<OutboxEntry>;
      return (
        typeof candidate.clientLeadId === 'string' &&
        typeof candidate.queuedAt === 'number' &&
        Boolean(candidate.lead) &&
        typeof candidate.lead === 'object'
      );
    });
  } catch {
    return [];
  }
}

function writeOutbox(entries: OutboxEntry[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(entries.slice(0, OUTBOX_LIMIT)));
  } catch {
    // Storage can be unavailable in private browsing; the form still works.
  }
}

function enqueueLead(lead: CrmLead, clientLeadId: string) {
  const entries = readOutbox();
  const existing = entries.find((entry) => entry.clientLeadId === clientLeadId);
  if (existing) {
    existing.lead = lead;
  } else {
    entries.unshift({ clientLeadId, lead, queuedAt: Date.now(), attempts: 0 });
  }
  writeOutbox(entries);
}

function removeOutboxEntry(clientLeadId: string) {
  writeOutbox(readOutbox().filter((entry) => entry.clientLeadId !== clientLeadId));
}

function markOutboxAttempt(clientLeadId: string) {
  const entries = readOutbox();
  const entry = entries.find((item) => item.clientLeadId === clientLeadId);
  if (!entry) return 1;
  entry.attempts += 1;
  entry.queuedAt = entry.queuedAt || Date.now();
  writeOutbox(entries);
  return entry.attempts;
}

function scheduleFlush(delay = RETRY_DELAYS_MS[0]) {
  if (typeof window === 'undefined') return;
  window.clearTimeout(retryTimer);
  retryTimer = window.setTimeout(() => {
    void flushCrmLeads();
  }, delay);
}

async function postCrmLead(lead: CrmLead): Promise<PostResult> {
  const endpoint = getCrmLeadEndpoint();
  if (!endpoint) return 'drop';

  const token = (import.meta.env.VITE_CRM_LEAD_TOKEN as string | undefined)?.trim();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'X-Website-Token': token } : {}),
      },
      body: JSON.stringify(lead),
      signal: controller.signal,
      keepalive: true,
    });
    if (response.ok) return 'sent';
    // Server errors and rate limits are worth retrying; validation/auth problems are not.
    if (response.status === 429 || response.status >= 500) return 'retry';
    return 'drop';
  } catch {
    return 'retry';
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Best-effort copy of an enquiry into the CRM. The website's Supabase insert is
 * still the primary lead store; the CRM copy is queued locally and retried on
 * the next page load or when the browser comes back online.
 */
export async function sendCrmLead(lead: CrmLead) {
  const clientLeadId = lead.clientLeadId?.trim() || makeClientLeadId();
  const payload: CrmLead = { ...lead, clientLeadId };
  if (!getCrmLeadEndpoint()) return false;

  enqueueLead(payload, clientLeadId);
  const result = await postCrmLead(payload);
  if (result === 'sent' || result === 'drop') {
    removeOutboxEntry(clientLeadId);
  } else {
    scheduleFlush();
  }
  return result === 'sent';
}

/** Retry any enquiries the CRM missed because it was stopped or unreachable. */
export function flushCrmLeads(): Promise<void> {
  if (flushing) return flushing;
  if (typeof window === 'undefined') return Promise.resolve();

  flushing = (async () => {
    const entries = readOutbox();
    const now = Date.now();
    for (const entry of entries) {
      if (now - entry.queuedAt > OUTBOX_MAX_AGE_MS) {
        removeOutboxEntry(entry.clientLeadId);
        continue;
      }
      const result = await postCrmLead(entry.lead);
      if (result === 'sent' || result === 'drop') {
        removeOutboxEntry(entry.clientLeadId);
        continue;
      }
      const attempts = markOutboxAttempt(entry.clientLeadId);
      scheduleFlush(RETRY_DELAYS_MS[Math.min(attempts - 1, RETRY_DELAYS_MS.length - 1)]);
      break;
    }
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}
