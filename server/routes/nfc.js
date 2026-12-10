import crypto from 'node:crypto';
import express from 'express';
import config from '../config.js';
import { query, queryOne } from '../db.js';
import {
  asyncRoute,
  badRequest,
  clientIp,
  rateLimit,
} from '../lib/http.js';
import { requireAdmin, requireAuth } from '../lib/middleware.js';
import { getSettings } from '../lib/settings.js';
import { sendEmail } from '../providers/email.js';
import { escapeHtml, isEmail } from '../lib/util.js';

const CARD_STATUSES = ['draft', 'active', 'revoked', 'lost'];
const PROFILE_LIMITS = {
  display_name: 80,
  designation: 100,
  company: 120,
  phone: 40,
  whatsapp: 40,
  email: 200,
  website: 300,
  instagram: 300,
  linkedin: 300,
  maps_url: 500,
  booking_url: 500,
  bio: 800,
  address: 400,
};
const PROFILE_FIELDS = Object.keys(PROFILE_LIMITS);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pageLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  keyFn: (req) => `nfc-page:${clientIp(req)}`,
  message: 'Too many card views. Please try again shortly.',
});
const leadLimiter = rateLimit({
  windowMs: 10 * 60_000,
  max: 8,
  keyFn: (req) => `nfc-lead:${clientIp(req)}`,
  message: 'Too many messages. Please try again later.',
});

function cardUrl(token) {
  return `${config.appUrl}/c/${encodeURIComponent(token)}`;
}

function cleanText(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

function normaliseProfile(input = {}) {
  const profile = {};
  for (const field of PROFILE_FIELDS) {
    const value = cleanText(input[field], PROFILE_LIMITS[field]);
    if (value) profile[field] = value;
  }
  return profile;
}

function safeHttpUrl(value) {
  let candidate = cleanText(value, 500);
  if (!candidate) return '';
  if (!/^https?:\/\//i.test(candidate)) candidate = `https://${candidate}`;
  try {
    const url = new URL(candidate);
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : '';
  } catch {
    return '';
  }
}

function whatsappNumber(value) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length === 10) digits = `${config.defaultCountryCode || '91'}${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function tapHash(ip) {
  return crypto.createHash('sha256').update(`${ip || 'unknown'}:${config.nfcIpSalt}`).digest('hex').slice(0, 32);
}

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

function buildProfile(card, client) {
  const stored = card.profile && typeof card.profile === 'object' ? card.profile : {};
  const pick = (key, fallback = '') => cleanText(stored[key], PROFILE_LIMITS[key] || 200) || fallback || '';
  return {
    display_name: pick('display_name', client?.name || card.label),
    designation: pick('designation'),
    company: pick('company', client?.business_name),
    phone: pick('phone', client?.mobile),
    whatsapp: pick('whatsapp', client?.mobile),
    email: pick('email', client?.email),
    website: pick('website'),
    instagram: pick('instagram'),
    linkedin: pick('linkedin'),
    maps_url: pick('maps_url'),
    booking_url: pick('booking_url'),
    bio: pick('bio'),
    address: pick('address', client?.address),
  };
}

function cardWithCounts(row) {
  return {
    ...row,
    url: cardUrl(row.token),
  };
}

function renderInactivePage() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#171735">
  <title>Card unavailable</title>
  <link rel="stylesheet" href="/css/nfc-public.css">
</head>
<body class="nfc-body nfc-inactive-body">
  <main class="nfc-inactive">
    <span class="nfc-inactive-mark">R</span>
    <h1>This card isn’t active</h1>
    <p>The card may have been replaced, revoked or not finished yet. Please ask the person who shared it for an updated link.</p>
  </main>
  <footer class="nfc-footer">Rayen Media · Digital cards</footer>
</body>
</html>`;
}

function actionButton({ href, label, kind, icon }) {
  return `<a class="nfc-action nfc-action-${kind}" href="${escapeHtml(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>
    <span class="nfc-action-icon">${icon}</span>
    <span>${escapeHtml(label)}</span>
  </a>`;
}

function iconSvg(name) {
  const icons = {
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.81a2 2 0 0 1-.45 2.11L8 10a16 16 0 0 0 6 6l1.36-1.36a2 2 0 0 1 2.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0 1 22 16.92z"/>',
    whatsapp: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-5.3A8.5 8.5 0 1 1 21 11.5z"/><path d="M8.1 7.8c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.3 0 .5-.2.7l-.5.6c-.1.1-.1.3 0 .4.5.9 1.2 1.6 2.1 2.1.1.1.3.1.4 0l.6-.5c.2-.2.4-.3.7-.2l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .5-.4.7-.5.3-1.1.4-1.7.3-1.8-.3-3.4-1.4-4.5-2.9-.8-1.1-1.2-2.3-1-3.4 0-.5.2-1 .5-1.4z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-13h4v2"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    map: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.globe}</svg>`;
}

function renderCardPage(card, client) {
  const profile = buildProfile(card, client);
  const initials = escapeHtml(
    profile.display_name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'R',
  );
  const actions = [];
  const phone = digitsOnly(profile.phone);
  const whatsapp = whatsappNumber(profile.whatsapp || profile.phone);
  const email = isEmail(profile.email) ? profile.email : '';
  const website = safeHttpUrl(profile.website);
  const instagram = safeHttpUrl(profile.instagram);
  const linkedin = safeHttpUrl(profile.linkedin);
  const maps = safeHttpUrl(profile.maps_url);
  const booking = safeHttpUrl(profile.booking_url);

  if (phone) actions.push(actionButton({ href: `tel:${phone}`, label: 'Call', kind: 'phone', icon: iconSvg('phone') }));
  if (whatsapp) actions.push(actionButton({ href: `https://wa.me/${whatsapp}`, label: 'WhatsApp', kind: 'whatsapp', icon: iconSvg('whatsapp') }));
  if (email) actions.push(actionButton({ href: `mailto:${email}`, label: 'Email', kind: 'mail', icon: iconSvg('mail') }));
  if (website) actions.push(actionButton({ href: website, label: 'Website', kind: 'web', icon: iconSvg('globe') }));

  const socialLinks = [
    instagram ? actionButton({ href: instagram, label: 'Instagram', kind: 'social', icon: iconSvg('instagram') }) : '',
    linkedin ? actionButton({ href: linkedin, label: 'LinkedIn', kind: 'social', icon: iconSvg('linkedin') }) : '',
    maps ? actionButton({ href: maps, label: 'Directions', kind: 'social', icon: iconSvg('map') }) : '',
    booking ? actionButton({ href: booking, label: 'Book a meeting', kind: 'social', icon: iconSvg('calendar') }) : '',
  ].filter(Boolean);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#171735">
  <meta property="og:title" content="${escapeHtml(profile.display_name)}">
  <meta property="og:description" content="${escapeHtml(profile.designation || profile.company || 'Digital business card')}">
  <title>${escapeHtml(profile.display_name)} · Digital card</title>
  <link rel="icon" href="/brand/rayen-favicon.png" type="image/png">
  <link rel="stylesheet" href="/css/nfc-public.css">
  <script src="/js/nfc-public.js" defer></script>
</head>
<body class="nfc-body">
  <main class="nfc-page">
    <section class="nfc-hero">
      <div class="nfc-brandline"><span class="nfc-brand-dot"></span> RAYEN MEDIA <span class="nfc-brand-divider"></span> DIGITAL CARD</div>
      <div class="nfc-avatar">${initials}</div>
      <h1>${escapeHtml(profile.display_name)}</h1>
      ${profile.designation ? `<p class="nfc-role">${escapeHtml(profile.designation)}</p>` : ''}
      ${profile.company ? `<p class="nfc-company">${escapeHtml(profile.company)}</p>` : ''}
      ${profile.bio ? `<p class="nfc-bio">${escapeHtml(profile.bio)}</p>` : ''}
      <div class="nfc-actions">${actions.join('')}</div>
    </section>

    <section class="nfc-panel">
      <div class="nfc-panel-head">
        <div><span class="nfc-kicker">Keep in touch</span><h2>Save the contact</h2></div>
        <a class="nfc-save" href="/c/${encodeURIComponent(card.token)}/contact.vcf">${iconSvg('download')}<span>Save contact</span></a>
      </div>
      ${profile.address ? `<p class="nfc-address">${escapeHtml(profile.address)}</p>` : ''}
      ${socialLinks.length ? `<div class="nfc-socials">${socialLinks.join('')}</div>` : ''}
    </section>

    <section class="nfc-panel nfc-lead-panel">
      <span class="nfc-kicker">Say hello</span>
      <h2>Share your details</h2>
      <p>Leave your name and number and we’ll get back to you.</p>
      <form id="nfc-lead-form" class="nfc-form" data-token="${escapeHtml(card.token)}" novalidate>
        <div class="nfc-form-grid">
          <label>Name<input name="name" type="text" maxlength="80" autocomplete="name" placeholder="Your name" required></label>
          <label>Phone<input name="phone" type="tel" maxlength="20" autocomplete="tel" placeholder="Your phone"></label>
          <label>Email<input name="email" type="email" maxlength="200" autocomplete="email" placeholder="you@example.com"></label>
          <label>Message<textarea name="message" rows="3" maxlength="1000" placeholder="What would you like to talk about?"></textarea></label>
        </div>
        <div class="nfc-honeypot" aria-hidden="true"><label>Company website<input name="company_website" type="text" tabindex="-1" autocomplete="off"></label></div>
        <label class="nfc-consent"><input name="consent" type="checkbox" required> I agree to be contacted about this enquiry.</label>
        <button class="nfc-submit" type="submit">Send my details</button>
        <p class="nfc-form-status" id="nfc-form-status" role="status" aria-live="polite"></p>
      </form>
    </section>

    <footer class="nfc-footer">
      <span>Rayen Media · Digital cards</span>
      ${config.websiteUrl ? `<a href="${escapeHtml(config.websiteUrl)}">Visit website</a>` : ''}
    </footer>
  </main>
</body>
</html>`;
}

function vcfEscape(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/* Public card pages are mounted at the site root. */
export const nfcPublicRouter = express.Router();

nfcPublicRouter.get(
  '/c/:token',
  pageLimiter,
  asyncRoute(async (req, res) => {
    const token = String(req.params.token || '');
    const card = await queryOne(
      `SELECT c.*, cl.name AS client_name, cl.business_name, cl.mobile AS client_mobile,
              cl.email AS client_email, cl.address AS client_address
       FROM nfc_cards c LEFT JOIN clients cl ON cl.id = c.client_id
       WHERE c.token = $1`,
      [token],
    );
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (!card || card.status !== 'active') {
      return res.status(404).type('html').send(renderInactivePage());
    }
    try {
      await query(
        'INSERT INTO nfc_taps (card_id, ip_hash, user_agent, referrer) VALUES ($1, $2, $3, $4)',
        [card.id, tapHash(clientIp(req)), cleanText(req.get('user-agent'), 300), cleanText(req.get('referer'), 300)],
      );
    } catch (error) {
      console.error('[nfc] tap logging failed:', error.message);
    }
    const client = {
      name: card.client_name,
      business_name: card.business_name,
      mobile: card.client_mobile,
      email: card.client_email,
      address: card.client_address,
    };
    res.type('html').send(renderCardPage(card, client));
  }),
);

nfcPublicRouter.get(
  '/c/:token/contact.vcf',
  pageLimiter,
  asyncRoute(async (req, res) => {
    const card = await queryOne(
      `SELECT c.*, cl.name AS client_name, cl.business_name, cl.mobile AS client_mobile,
              cl.email AS client_email, cl.address AS client_address
       FROM nfc_cards c LEFT JOIN clients cl ON cl.id = c.client_id
       WHERE c.token = $1`,
      [String(req.params.token || '')],
    );
    if (!card || card.status !== 'active') return res.status(404).send('Card not found');
    const client = {
      name: card.client_name,
      business_name: card.business_name,
      mobile: card.client_mobile,
      email: card.client_email,
      address: card.client_address,
    };
    const profile = buildProfile(card, client);
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${vcfEscape(profile.display_name)}`,
      profile.company ? `ORG:${vcfEscape(profile.company)}` : '',
      profile.designation ? `TITLE:${vcfEscape(profile.designation)}` : '',
      profile.phone ? `TEL;TYPE=CELL:${vcfEscape(digitsOnly(profile.phone))}` : '',
      profile.email ? `EMAIL;TYPE=INTERNET:${vcfEscape(profile.email)}` : '',
      profile.website ? `URL:${vcfEscape(safeHttpUrl(profile.website))}` : '',
      profile.address ? `ADR;TYPE=WORK:;;${vcfEscape(profile.address)};;;;` : '',
      profile.bio ? `NOTE:${vcfEscape(profile.bio)}` : '',
      'END:VCARD',
    ].filter(Boolean);
    res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${profile.display_name.replace(/[^a-z0-9]+/gi, '-')}.vcf"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(`${lines.join('\r\n')}\r\n`);
  }),
);

/* Public lead form endpoint is mounted before CSRF (same as website leads). */
export const nfcLeadPublicRouter = express.Router();

nfcLeadPublicRouter.post(
  '/api/nfc/:token/lead',
  leadLimiter,
  asyncRoute(async (req, res) => {
    const card = await queryOne('SELECT * FROM nfc_cards WHERE token = $1', [String(req.params.token || '')]);
    if (!card || card.status !== 'active') {
      return res.status(404).json({ error: { code: 'not_found', message: 'Card not found.' } });
    }
    const body = req.body || {};
    if (String(body.company_website || '').trim()) return res.status(201).json({ ok: true });
    const name = cleanText(body.name, 80);
    const phone = digitsOnly(body.phone).slice(-15);
    const email = cleanText(body.email, 200).toLowerCase();
    const message = cleanText(body.message, 1000);
    const consent = body.consent === true || body.consent === 'true' || body.consent === 'on';
    if (name.length < 2) throw badRequest('Please enter your name.');
    if (!phone && !email) throw badRequest('Add a phone number or email so we can reply.');
    if (phone && (phone.length < 7 || phone.length > 15)) throw badRequest('Please enter a valid phone number.');
    if (email && !isEmail(email)) throw badRequest('Please enter a valid email address.');
    if (!consent) throw badRequest('Please agree to be contacted.');

    const lead = await queryOne(
      `INSERT INTO nfc_leads (card_id, name, phone, email, message, consent)
       VALUES ($1, $2, $3, $4, $5, true) RETURNING *`,
      [card.id, name, phone || null, email || null, message || null],
    );

    try {
      const settings = await getSettings();
      const recipient = config.leadNotifyEmail || settings.business.email;
      const text = [
        'A new lead arrived from an NFC card.',
        '',
        `Card: ${card.label}`,
        `Name: ${name}`,
        `Phone: ${phone || '—'}`,
        `Email: ${email || '—'}`,
        '',
        `Message: ${message || '(not provided)'}`,
        '',
        'Open CRM → NFC Cards for the card history.',
      ].join('\n');
      await sendEmail({ to: recipient, subject: `New NFC lead — ${name}`, text, replyTo: email || undefined });
    } catch (error) {
      console.error('[nfc] lead notification failed:', error.message);
    }

    res.status(201).json({ ok: true, id: lead.id });
  }),
);

/* Authenticated card registry, mounted at /api/nfc/cards. */
const adminRouter = express.Router();
adminRouter.use(requireAuth);

function parseProfile(body) {
  if (body === undefined) return undefined;
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('Invalid profile data.');
  return normaliseProfile(body);
}

function parseStatus(value, fallback) {
  if (value === undefined) return fallback;
  if (!CARD_STATUSES.includes(String(value))) throw badRequest('Unknown card status.');
  return String(value);
}

function parseClientId(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (!UUID_RE.test(String(value))) throw badRequest('Invalid client.');
  return String(value);
}

adminRouter.get(
  '/',
  asyncRoute(async (req, res) => {
    const status = CARD_STATUSES.includes(String(req.query.status)) ? String(req.query.status) : null;
    const search = cleanText(req.query.search, 80);
    const params = [];
    const where = [];
    if (status) {
      params.push(status);
      where.push(`c.status = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      where.push(`(c.label ILIKE $${params.length} OR cl.name ILIKE $${params.length} OR cl.business_name ILIKE $${params.length})`);
    }
    const { rows } = await query(
      `SELECT c.*, cl.name AS client_name, cl.business_name,
              (SELECT count(*)::int FROM nfc_taps t WHERE t.card_id = c.id) AS tap_count,
              (SELECT max(t.tapped_at) FROM nfc_taps t WHERE t.card_id = c.id) AS last_tap_at,
              (SELECT count(*)::int FROM nfc_leads l WHERE l.card_id = c.id) AS lead_count
       FROM nfc_cards c
       LEFT JOIN clients cl ON cl.id = c.client_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY c.created_at DESC
       LIMIT 300`,
      params,
    );
    const counts = await queryOne(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE status = 'active')::int AS active,
              count(*) FILTER (WHERE status = 'draft')::int AS draft,
              (SELECT count(*)::int FROM nfc_taps) AS taps,
              (SELECT count(*)::int FROM nfc_leads) AS leads
       FROM nfc_cards`,
    );
    res.json({ cards: rows.map(cardWithCounts), counts });
  }),
);

adminRouter.get(
  '/:id([0-9a-f-]{36})',
  asyncRoute(async (req, res) => {
    const card = await queryOne(
      `SELECT c.*, cl.name AS client_name, cl.business_name,
              (SELECT count(*)::int FROM nfc_taps t WHERE t.card_id = c.id) AS tap_count,
              (SELECT max(t.tapped_at) FROM nfc_taps t WHERE t.card_id = c.id) AS last_tap_at,
              (SELECT count(*)::int FROM nfc_leads l WHERE l.card_id = c.id) AS lead_count
       FROM nfc_cards c LEFT JOIN clients cl ON cl.id = c.client_id WHERE c.id = $1`,
      [req.params.id],
    );
    if (!card) return res.status(404).json({ error: { code: 'not_found', message: 'Card not found.' } });
    const [taps, leads] = await Promise.all([
      query('SELECT id, tapped_at, user_agent FROM nfc_taps WHERE card_id = $1 ORDER BY tapped_at DESC LIMIT 50', [card.id]),
      query('SELECT * FROM nfc_leads WHERE card_id = $1 ORDER BY created_at DESC LIMIT 50', [card.id]),
    ]);
    res.json({ card: cardWithCounts(card), taps: taps.rows, leads: leads.rows });
  }),
);

adminRouter.post(
  '/',
  asyncRoute(async (req, res) => {
    const body = req.body || {};
    const label = cleanText(body.label, 120);
    if (label.length < 2) throw badRequest('Give the card a label.');
    const status = parseStatus(body.status, 'draft');
    const clientId = parseClientId(body.client_id) ?? null;
    if (clientId) {
      const client = await queryOne('SELECT id FROM clients WHERE id = $1', [clientId]);
      if (!client) throw badRequest('Client not found.');
    }
    const token = crypto.randomBytes(18).toString('base64url');
    const card = await queryOne(
      `INSERT INTO nfc_cards (token, label, client_id, card_type, profile, status, created_by)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7) RETURNING *`,
      [
        token,
        label,
        clientId,
        cleanText(body.card_type, 60) || 'NTAG215',
        JSON.stringify(normaliseProfile(body.profile || { display_name: label })),
        status,
        req.user.id,
      ],
    );
    res.status(201).json({ card: cardWithCounts({ ...card, tap_count: 0, lead_count: 0 }) });
  }),
);

adminRouter.patch(
  '/:id',
  asyncRoute(async (req, res) => {
    const body = req.body || {};
    const updates = [];
    const params = [req.params.id];
    const add = (column, value) => {
      params.push(value);
      updates.push(`${column} = $${params.length}`);
    };

    if (body.label !== undefined) {
      const label = cleanText(body.label, 120);
      if (label.length < 2) throw badRequest('Give the card a label.');
      add('label', label);
    }
    if (body.status !== undefined) add('status', parseStatus(body.status));
    if (body.card_type !== undefined) add('card_type', cleanText(body.card_type, 60) || 'NTAG215');
    if (body.tag_uid !== undefined) add('tag_uid', cleanText(body.tag_uid, 120) || null);
    if (body.locked !== undefined) add('locked', Boolean(body.locked));
    if (body.profile !== undefined) add('profile', JSON.stringify(parseProfile(body.profile)));
    if (body.client_id !== undefined) {
      const clientId = parseClientId(body.client_id);
      if (clientId) {
        const client = await queryOne('SELECT id FROM clients WHERE id = $1', [clientId]);
        if (!client) throw badRequest('Client not found.');
      }
      add('client_id', clientId);
    }
    if (!updates.length) throw badRequest('Nothing to update.');
    const card = await queryOne(
      `UPDATE nfc_cards SET ${updates.join(', ')}, updated_at = now()
       WHERE id = $1 RETURNING *`,
      params,
    );
    if (!card) return res.status(404).json({ error: { code: 'not_found', message: 'Card not found.' } });
    res.json({ card: cardWithCounts(card) });
  }),
);

adminRouter.post(
  '/:id/encoded',
  asyncRoute(async (req, res) => {
    const body = req.body || {};
    const card = await queryOne(
      `UPDATE nfc_cards SET
         encoded_at = now(),
         tag_uid = COALESCE($2, tag_uid),
         card_type = COALESCE($3, card_type),
         locked = COALESCE($4, locked),
         status = CASE WHEN status = 'draft' THEN 'active' ELSE status END,
         updated_at = now()
       WHERE id = $1 RETURNING *`,
      [
        req.params.id,
        cleanText(body.tag_uid, 120) || null,
        cleanText(body.card_type, 60) || null,
        body.locked === undefined ? null : Boolean(body.locked),
      ],
    );
    if (!card) return res.status(404).json({ error: { code: 'not_found', message: 'Card not found.' } });
    res.json({ card: cardWithCounts(card) });
  }),
);

const csvCell = (value) => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

adminRouter.get(
  '/export.csv',
  requireAdmin,
  asyncRoute(async (_req, res) => {
    const { rows } = await query(
      `SELECT c.*, cl.name AS client_name,
              (SELECT count(*)::int FROM nfc_taps t WHERE t.card_id = c.id) AS tap_count,
              (SELECT count(*)::int FROM nfc_leads l WHERE l.card_id = c.id) AS lead_count
       FROM nfc_cards c LEFT JOIN clients cl ON cl.id = c.client_id
       ORDER BY c.created_at DESC`,
    );
    const header = ['Label', 'URL', 'Token', 'Status', 'Client', 'Card type', 'Tag UID', 'Encoded at', 'Taps', 'Leads'];
    const lines = [
      header.join(','),
      ...rows.map((card) =>
        [
          card.label,
          cardUrl(card.token),
          card.token,
          card.status,
          card.client_name,
          card.card_type,
          card.tag_uid,
          card.encoded_at?.toISOString?.() || card.encoded_at,
          card.tap_count,
          card.lead_count,
        ].map(csvCell).join(','),
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nfc-cards.csv"');
    res.send(lines.join('\r\n'));
  }),
);

export default adminRouter;
