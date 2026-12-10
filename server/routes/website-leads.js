import { Router } from 'express';
import config from '../config.js';
import { query, queryOne } from '../db.js';
import { asyncRoute, badRequest, clientIp, rateLimit } from '../lib/http.js';
import { requireAuth } from '../lib/middleware.js';
import { getSettings } from '../lib/settings.js';
import { requireAdmin } from '../lib/middleware.js';
import { sendEmail } from '../providers/email.js';

const STATUSES = ['new', 'contacted', 'archived'];

const leadLimiter = rateLimit({
  windowMs: 10 * 60_000,
  max: 10,
  keyFn: (req) => `website-lead:${clientIp(req)}`,
  message: 'Too many enquiries from this device. Please try again later.',
});

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function cors(req, res, next) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Website-Token');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return next();
}

/* Public endpoint used by the website enquiry form (mounted before CSRF). */
export const websiteLeadPublicRouter = Router();

websiteLeadPublicRouter.use(cors);
websiteLeadPublicRouter.post(
  '/website-lead',
  leadLimiter,
  asyncRoute(async (req, res) => {
    if (config.websiteLeadToken && req.get('X-Website-Token') !== config.websiteLeadToken) {
      return res.status(401).json({ error: { code: 'unauthorized', message: 'Invalid website token.' } });
    }

    const body = req.body || {};
    const fullName = String(body.fullName ?? body.full_name ?? '').trim();
    const mobile = String(body.mobile ?? '').replace(/\D/g, '').slice(-10);
    const email = String(body.email ?? '').trim().toLowerCase();
    const message = String(body.message ?? '').trim().slice(0, 1000);
    const service = String(body.service ?? 'General').trim().slice(0, 120) || 'General';
    const pageUrl = String(body.pageUrl ?? body.page_url ?? '').trim().slice(0, 500);
    const utm = body.utm && typeof body.utm === 'object' ? body.utm : {};
    const rawClientLeadId = String(body.clientLeadId ?? body.client_lead_id ?? '').trim();
    const clientLeadId = /^[A-Za-z0-9-]{8,80}$/.test(rawClientLeadId) ? rawClientLeadId : null;

    // Honeypot hit: pretend it worked, write nothing.
    if (String(body.company_website ?? '').trim()) {
      return res.status(201).json({ ok: true });
    }

    if (fullName.length < 2 || fullName.length > 80) throw badRequest('Please enter your full name.');
    if (!/^[6-9]\d{9}$/.test(mobile)) throw badRequest('Please enter a valid 10-digit mobile number.');
    if (!isEmail(email) || email.length > 200) throw badRequest('Please enter a valid email address.');

    const lead = await queryOne(
      `INSERT INTO website_leads (full_name, mobile, email, message, service, page_url, utm, client_lead_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
       ON CONFLICT (client_lead_id) DO NOTHING
       RETURNING *`,
      [fullName, mobile, email, message, service, pageUrl, JSON.stringify(utm), clientLeadId],
    );

    // A retry of the same browser submission already reached the CRM.
    if (!lead && clientLeadId) {
      const existing = await queryOne('SELECT id FROM website_leads WHERE client_lead_id = $1', [clientLeadId]);
      if (existing) return res.status(200).json({ ok: true, id: existing.id, duplicate: true, delivery: 'skipped' });
    }
    if (!lead) throw new Error('Could not save the website lead.');

    let delivery = 'skipped';
    try {
      const settings = await getSettings();
      const recipient = config.leadNotifyEmail || settings.business.email;
      const subject = `New website enquiry — ${fullName}`;
      const text = [
        'A new enquiry came in through the Rayen Media website.',
        '',
        `Name: ${fullName}`,
        `Mobile: ${mobile}`,
        `Email: ${email}`,
        `Service: ${service}`,
        `Page: ${pageUrl || '—'}`,
        '',
        message ? `Message:\n${message}` : 'Message: (not provided)',
        '',
        'Open the CRM → Website leads to follow up.',
      ].join('\n');
      const result = await sendEmail({ to: recipient, subject, text, replyTo: email });
      delivery = result.status;
    } catch (error) {
      console.error('[website-lead] notification failed:', error.message);
      delivery = 'failed';
    }

    res.status(201).json({ ok: true, id: lead.id, delivery });
  }),
);

/* Authenticated inbox + CSV export (mounted at /api/leads). */
const websiteLeadAdminRouter = Router();
websiteLeadAdminRouter.use(requireAuth);

websiteLeadAdminRouter.get(
  '/',
  asyncRoute(async (req, res) => {
    const status = STATUSES.includes(req.query.status) ? req.query.status : null;
    const { rows } = await query(
      `SELECT * FROM website_leads
       ${status ? 'WHERE status = $1' : ''}
       ORDER BY created_at DESC
       LIMIT 300`,
      status ? [status] : [],
    );
    const counts = await queryOne(
      `SELECT
         count(*)::int AS total,
         count(*) FILTER (WHERE status = 'new')::int AS new,
         count(*) FILTER (WHERE status = 'contacted')::int AS contacted,
         count(*) FILTER (WHERE status = 'archived')::int AS archived
       FROM website_leads`,
    );
    res.json({ leads: rows, counts });
  }),
);

websiteLeadAdminRouter.patch(
  '/:id',
  asyncRoute(async (req, res) => {
    const status = String(req.body?.status || '');
    if (!STATUSES.includes(status)) throw badRequest('Unknown lead status.');
    const lead = await queryOne(
      'UPDATE website_leads SET status = $2, updated_at = now() WHERE id = $1 RETURNING *',
      [req.params.id, status],
    );
    if (!lead) return res.status(404).json({ error: { code: 'not_found', message: 'Lead not found.' } });
    res.json({ lead });
  }),
);

const csvCell = (value) => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

websiteLeadAdminRouter.get(
  '/export.csv',
  requireAdmin,
  asyncRoute(async (_req, res) => {
    const { rows } = await query('SELECT * FROM website_leads ORDER BY created_at DESC');
    const header = ['Created', 'Name', 'Mobile', 'Email', 'Service', 'Message', 'Page', 'Status'];
    const lines = [
      header.join(','),
      ...rows.map((lead) =>
        [
          lead.created_at?.toISOString?.() || lead.created_at,
          lead.full_name,
          lead.mobile,
          lead.email,
          lead.service,
          lead.message,
          lead.page_url,
          lead.status,
        ]
          .map(csvCell)
          .join(','),
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="website-leads.csv"');
    res.send(lines.join('\r\n'));
  }),
);

export default websiteLeadAdminRouter;
