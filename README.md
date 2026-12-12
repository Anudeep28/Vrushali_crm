# Rayen Media CRM

A complete client & work CRM for a digital and social marketing studio. It replaces spreadsheets and chat-thread chaos with one calm workspace: clients, service work, automated quotations, WhatsApp/email updates, deadline priorities and a cost/usage breakdown.

Built for a laptop first (Windows + PostgreSQL), responsive on desktop, tablet and phone, and ready to move to a hosted server when needed.

![Dashboard](docs/screenshots/desktop-dashboard.png)

---

## What it does

| Area | What you get |
| --- | --- |
| **Clients** | New client form with name, business, mobile, email, address, next meeting and notes. Save as a **lead / in discussion** or as a confirmed client; the client list has lead, active, completed and archived tabs with search and sorting. |
| **Leads pipeline** | A board that groups leads by what needs doing next — due now, this week, scheduled, cooling, unscheduled — with follow-up reminders. Confirm a lead to create its quotation and send the welcome note, snooze the next nudge, chase it now, or archive it. |
| **Tasks & working notes** | Per-service checklist tasks (add, tick off, edit, due date) and a private, timestamped working journal for each service. Both are internal-only: they never appear on a quotation, PDF or client email. |
| **Website leads** | Enquiries captured from the public Rayen Media website, with contact links, status triage, owner email notification and CSV export. |
| **NFC cards** | Tap-to-open digital business cards. The tag stores only a short `/c/<token>` link; the profile, active/revoked status, tap log and card enquiries live in the CRM. Includes Web NFC writing on supported phones, contact-card download and per-card lead capture. |
| **Work & services** | Multiple services per client from a 17-service catalogue plus custom services. Each has status, priority, service type (one-time, short-term, long-term, monthly, weekly, daily), editable due date, optional short name, vendor/outsourced business, outsourced amount, your quoted amount and auto-calculated total. |
| **Software & subscriptions** | Unlimited software rows per service with vendor, subscription amount and billing cycle (weekly/monthly/quarterly/yearly/one-time). A line can be subscription-based, pay-as-you-go or both; ad-hoc purchases (API credits, top-ups) are recorded against the line for internal cost tracking. |
| **Quotations** | Automatic quote number, branded public quotation page and PDF, itemised services and totals, configurable tax, validity, terms and payment terms. |
| **Client notifications** | On client creation, a welcome message plus the quotation is prepared for **WhatsApp and email**. When a work item is completed, a completion message is prepared for both channels. When the **last piece of work is finished**, a warm, personalised thank-you note is sent once on WhatsApp and email. Updated quotes can be re-sent with one tap. |
| **Dashboard** | Overdue, due today and due-this-week counts, a priority queue grouped by client with expand/collapse and due-date filters, outsourced deliveries expected today with the vendor name, upcoming meetings, recent completions and an activity feed. |
| **Search** | A ⌘K / Ctrl-K command palette searches clients and jumps to any page. |
| **History** | Completed clients keep every detail — work, amounts, quote, messages and timeline. |
| **Usage & costs** | Per-service quoted value with studio/outsourced split, category chart, client consumption, monthly trend and normalised monthly/yearly software spend. |
| **Settings** | Business identity, quotation defaults, message templates, delivery status, service catalogue, admin profile/password and data tools. |
| **Security** | Admin login with scrypt password hashing, database-backed sessions, CSRF protection, login rate limits, strict security headers and expiring sessions. |

### Screens

| Desktop | Mobile |
| --- | --- |
| ![Clients](docs/screenshots/desktop-clients.png) | ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) |
| ![New client](docs/screenshots/desktop-new-client.png) | ![Mobile new client](docs/screenshots/mobile-new-client.png) |
| ![Quotation](docs/screenshots/desktop-quotation.png) | ![Mobile quotation](docs/screenshots/mobile-quotation.png) |

---

## Quick start (this laptop)

The project already contains a private PostgreSQL cluster in `.pgdata` (port **5434**) and a seeded admin account.

```powershell
cd "C:\Users\PC\Documents\deepseek-harness\Vrushali_CRM"

npm install            # once
npm run db:start       # start the local PostgreSQL cluster
npm run setup          # migrations + catalogue + defaults (safe to re-run)
npm start              # http://localhost:3000
```

**First login**

* Email: `vrushali@vrushalidigital.in`
* Password: find it in `.env` → `ADMIN_PASSWORD` (the bootstrap password was set during installation).

> Change this password immediately: **Settings → Security → Change password**. The password is intentionally not written in this README.

Useful commands:

```powershell
npm run db:status      # is PostgreSQL running?
npm run db:stop        # stop the local database
npm run seed:demo      # load/refresh 10 realistic demo clients
npm run setup          # apply migrations / defaults again
npm test               # full API workflow test on a throwaway database
```

### PostgreSQL processes and console windows

PostgreSQL is a multi-process server. You will normally see one parent `postgres.exe` plus checkpointer, bgwriter, WAL writer, autovacuum, background workers and one backend per active CRM connection. That is expected, not a leak.

This laptop also runs the standard **PostgreSQL 17 Windows service** on port **5432** (seven processes). The CRM deliberately uses its own private cluster in `.pgdata` on port **5434**, so the two do not interfere.

`npm run db:start` now launches the CRM cluster through a hidden PowerShell wrapper, so it does **not** open a PostgreSQL console/terminal window. If a PostgreSQL window is still visible from an older manual start, stop it with `npm run db:stop` and start again with `npm run db:start`. Do not press Ctrl+C in a PostgreSQL window — that sends a control event to the server.

To explore the workspace with demo data, `npm run seed:demo` adds 7 active and 3 completed sample clients, 32 work items, 18 software subscriptions, activity and messages. Remove them any time from **Settings → Data → Remove sample data**; real clients are never touched.

### Open it on your phone or tablet

The app listens on your network. While the laptop is on the same Wi-Fi:

1. Run `npm start` and note the `Network:` URL it prints (e.g. `http://192.168.0.216:3000`).
2. Open that URL on the phone/tablet.
3. To make client quotation links work on the phone too, set `APP_URL` in `.env` to the same LAN URL and restart.

If the laptop's LAN IP changes, update `APP_URL` and restart. For clients outside your Wi-Fi, see [Deployment](docs/DEPLOYMENT.md) (public HTTPS URL required).

---

## Daily workflow

1. **Add a client** → *New client*. Choose **Lead / in discussion** for an enquiry that has not confirmed yet (no quotation or message is sent; follow-up reminders start), or **Confirmed client** to add their details, one or more services, vendor costs, your amounts and software. The live quotation summary shows the total. Saving a confirmed client queues the welcome message + quotation for WhatsApp and email.
2. **Work the Leads board** (**Leads** in the sidebar). Leads are grouped by what needs doing next. Confirm a lead to build its quotation and send the welcome note, snooze the next reminder, send a follow-up digest now, or archive a lead that has gone cold. The reminder sweep nudges the team every 3 days (max 5 nudges) at 10:00 IST until each lead is confirmed or archived.
3. **Open the Dashboard** every morning. The priority queue is grouped by client and expands to show the services behind each due date; filter it to overdue, today or this week. *Outsourced deliveries* lists vendor work expected today or already overdue, with the vendor name and amount.
4. **Work the client page.** Mark a work item complete with one click. The completion message is prepared for WhatsApp and email, and the client's history is updated. Add or edit services, vendors, amounts and software any time. Use the per-service **Tasks** checklist for the small jobs and **Working notes** for a private log of what happened — neither is ever shown to the client. When the **last open work item** is completed, a heartfelt thank-you note is prepared automatically for both channels — no extra step.
5. **Send messages.** In preview mode, open **Messages** (Notification centre), inspect exactly what the client will receive and tap *Open in WhatsApp* / *Open in mail app*. With SMTP/WhatsApp API configured, delivery is automatic.
6. **Mark the client completed** when the engagement is over. They move to **History** with all information intact. Reopen any time (reopening starts a new engagement, so a future final completion can send a fresh thank-you note).
7. **Review Usage & costs** monthly to see which services, clients and software subscriptions are consuming the most. Switch between *Active clients* and *All clients*.

### How quotations work

* Quote numbers look like `RM-2026-1001` and are generated automatically (prefix configurable in **Settings → Quotation**; older quotes keep the prefix they were issued with).
* Each client gets a private, unguessable link (`/q/<token>`) and a matching PDF (`/q/<token>/pdf`).
* The client-facing quotation shows **services, due dates, service totals, tax and grand total only**. Vendor costs, your margin and software subscriptions stay internal — the client never sees them.
* The public page is print-ready and mobile-friendly; the PDF is A4, paginated and attached to the email when email delivery is enabled.
* Tax % and label, validity days, intro, terms and payment terms are editable in **Settings → Quotation**.
* Quotes are live: editing work amounts or tax updates the same link (regenerate the link by deleting the client only if you need to revoke it).

### How notifications work

* Every message is stored in **Messages (Notification centre)** with channel, recipient, status and full body.
* Statuses: `Queued` → `Sent` / `Preview` (simulated) / `Failed` (with retry). Failed messages retry up to 3 times with backoff.
* **Preview mode is the default.** Nothing leaves the laptop; each message has a one-tap send link (`wa.me` / `mailto:`). This is the recommended day-one setup.
* Enable real delivery by editing `.env` (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#delivery-channels)) and restarting. Email: SMTP or Resend. WhatsApp: Meta Cloud API or Twilio.
* Welcome and completion messages are deduplicated: completing the same work twice does not notify the client twice.
* **Thank-you note:** when every piece of the client's scope is complete (all services completed, none open), one warm thank-you note is queued for WhatsApp and email. It is editable in **Settings → Message templates → Thank-you note**, can be switched off in **Settings → Notifications**, is sent only once per engagement, and is personalised with the client name, business, services worked on, total and project link. Marking the client completed directly (which closes remaining work) also sends it; moving the client to history later does not send it twice.
* **Lead follow-up reminders:** while a client stays a **lead**, the CRM emails the team a follow-up digest every 3 days (up to 5 nudges, first one snapped to 10:00 IST). Nothing is ever sent to the lead automatically. Confirm the lead to send the welcome note + quotation, snooze to move the next nudge, or archive a lead that has gone cold. The cadence and recipient list live in the `notifications` settings object (`reminder_interval_days`, `reminder_max_nudges`, `reminder_recipients`, `reminders_enabled`, `reminder_hour`, `reminder_utc_offset`).

### How website leads sync

* The website saves every enquiry to Supabase first, then posts a copy to the CRM at `/api/public/website-lead`. Successful copies appear in **Website leads** and trigger the owner email.
* If the CRM is stopped, restarted or temporarily unreachable, the website queues the CRM copy in the visitor’s browser and retries it on the next page load, when the browser comes back online, or when the visitor returns to the tab. Retries carry the same `clientLeadId`, so the CRM stores each enquiry once.
* A lead that failed while the CRM was down is **not lost**: it remains in Supabase (`enquiries`) and the browser queue. If the browser queue was cleared, copy the row from the Supabase dashboard into the CRM (or import it with a Supabase service-role key).
* The public endpoint is protected by a 10-per-10-minutes per-IP rate limit, a honeypot and optional `WEBSITE_LEAD_TOKEN`; the CRM database also has a unique index on `client_lead_id`.

### How NFC cards work

* Use **NFC cards → New card** to create a digital card, optionally linking it to a client. Profile fields fall back to the linked client’s name, business, phone, email and address.
* The physical tag holds **only a short link** (`/c/<random token>`). All personal data, the profile and the status stay in the CRM, so a card can be edited, revoked or replaced without rewriting the tag.
* Write the link to an **NTAG213 / NTAG215 / NTAG216** tag in either of these ways:
  * **Web NFC:** supported Chrome on Android — open a card → *Write to tag* and hold the tag against the phone.
  * **Any NFC writing app:** copy the card link, write it as a URL/URI record, then use *Mark as written* in the CRM. You can paste the tag UID so the physical card is traceable.
* A card starts as a **draft** and is not public. Writing or marking it written auto-activates it; you can also activate, mark lost or revoke a card at any time. Revoked/lost cards show a neutral “card isn’t active” page.
* Each tap records one tap event (IP is stored only as a salted hash) and every tap opens the live card. The **Leads from this card** panel lists the enquiries submitted from the card’s form; the owner also receives an email when email delivery is configured.
* The public card is `noindex, nofollow`, has no personal data in the tag, and exposes a **Save contact** VCF download plus call, WhatsApp, email, website, social, directions and booking actions.
* Export the full card registry from **NFC cards → Export CSV** (admin only).

### How usage costs are calculated

* Service value = **outsourced amount + my quoted amount** (or the line total stored on the work item); cancelled work is excluded.
* Software monthly equivalent = monthly + yearly/12 + quarterly/3 + weekly × 52/12. One-time costs are shown separately.
* Software lines can be **subscription**, **pay-as-you-go** or **both**. Pay-as-you-go purchases (API credits, top-ups) are recorded per line with a date and are included in internal cost tracking only — they are never shown on the client quotation, PDF or email.
* Service totals are shown with the studio/vendor split and their share of total quoted value.

---

## Configuration

All configuration lives in `.env` (copy from `.env.example` on a new machine). Key values:

| Variable | Purpose |
| --- | --- |
| `APP_PORT` / `APP_HOST` | App port and bind address (`0.0.0.0` allows phones on the LAN). |
| `APP_URL` | Base URL used inside quotation links and public NFC card links. Use LAN IP for in-office demos, public HTTPS in production. |
| `WEBSITE_URL` | Rayen Media website URL used by the **Back to website** link and logo on the login page. Empty = same host on port 5173 while local. |
| `WEBSITE_LEAD_TOKEN` / `LEAD_NOTIFY_EMAIL` | Shared token for the website lead endpoint and the inbox that receives website/NFC lead notifications (falls back to the business email in Settings). |
| `NFC_IP_SALT` | Optional salt for hashed tap IP addresses (defaults to a built-in value; change it before public use). |
| `DATABASE_URL` | PostgreSQL connection string (local cluster or hosted). |
| `PG_BIN`, `PG_DATA`, `PG_PORT` | Paths for the bundled local cluster (`npm run db:start`). |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Only used while no admin exists (first `npm run setup`). |
| `SESSION_TTL_DAYS`, `COOKIE_SECURE` | Session lifetime and Secure cookie flag (set `true` behind HTTPS). |
| `EMAIL_MODE` | `console` (preview), `smtp` or `resend`. |
| `WHATSAPP_MODE` | `link` (preview + one-tap send), `cloud` (Meta) or `twilio`. |
| `DEFAULT_COUNTRY_CODE` | Used to build WhatsApp links for 10-digit numbers (default `91`). |

Business profile, quotation settings, message templates and notification switches are editable in the UI and stored in PostgreSQL. Provider credentials stay in `.env`.

---

## Data & backups

Data lives in PostgreSQL. The local cluster stores its files in `.pgdata` (excluded from git).

```powershell
# stop the app first (Ctrl+C), then:
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" `
  -h 127.0.0.1 -p 5434 -U crm_admin -d vrushali_crm `
  -F c -f "backup-$(Get-Date -Format yyyyMMdd).dump"
```

Restore into an empty database:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" `
  -h 127.0.0.1 -p 5434 -U crm_admin -d vrushali_crm `
  --clean --if-exists "backup-20261201.dump"
```

For a hosted database, use the provider's automated backups and point `DATABASE_URL` at it. Full details, including moving to a server, are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Testing

```powershell
npm test
```

Creates a throwaway `vrushali_crm_test` database, applies the schema, boots the app on a random port and checks 40 behaviours: auth/CSRF, client + quote creation, welcome & completion messages on both channels, the automatic thank-you note when the last work item is finished (including direct client completion), internal working notes, per-service tasks, usage purchases (and that they never leak onto the quotation), lead follow-up + snooze + confirm, PDF/HTML quotation, grouped dashboard, usage maths, tax, catalogue management, history and logout. The test database is removed afterwards and the real data is untouched.

Development helpers (need headless Chrome with `--remote-debugging-port=9222` running):

* `node scripts/cdp-screenshots.mjs` — captures every screen at desktop/tablet/mobile into `docs/screenshots` and checks for console errors/overflow.
* `node scripts/ui-smoke.mjs` — drives a real browser through client creation, notification delivery and service completion.
* `node scripts/nfc-ui-qa.mjs` — captures the NFC list, detail, editor and public card screens; checks overflow and console errors.
* `node scripts/nfc-ui-flow-qa.mjs` — drives create → mark written → edit → revoke through the real UI, API and database, then removes the temporary card.
* `node scripts/login-ui-qa.mjs` — checks the login logo/back-to-website links and signs in through the real form.

---

## Project structure

```
server/
  index.js              app bootstrap, security middleware, routes
  config.js             env configuration
  db.js                 PostgreSQL pool + transactions
  setup.js              migrations, catalogue, defaults, first admin
  seed-demo.js          realistic sample data
  migrations/           versioned SQL schema
  routes/               auth, clients, services, software, tasks, purchases,
                        journal, dashboard, usage, notifications, settings,
                        website leads, NFC cards, public quotes and public
                        NFC card pages
  lib/                  auth, validation, settings, quote data, notifications,
                        lead pipeline helpers, follow-up reminders, activity,
                        HTTP helpers, quotation HTML/PDF renderer
  providers/            email (SMTP/Resend) and WhatsApp (Cloud/Twilio/link)
public/
  app.html / login.html
  css/                  design system + layouts
  js/                   SPA shell, command palette, views and shared UI helpers
scripts/                db start/stop, smoke tests, screenshot QA
docs/                   deployment guide + screenshots
vrushali_figma_website/
  project/              public Rayen Media website (Vite + React + TypeScript)
```

Stack: Node.js 22, Express 4, PostgreSQL 17, vanilla ES modules (no build step), PDFKit, Nodemailer.

### Rayen Media website

The public website lives in [`vrushali_figma_website/project`](vrushali_figma_website/project) and is a separate Vite + React + TypeScript app with a statically prerendered SEO layer. It is served independently from the CRM and posts enquiries to the CRM's `/api/public/website-lead` endpoint (see [the website README](vrushali_figma_website/project/README.md)).

```powershell
cd vrushali_figma_website/project
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ + prerendered routes, sitemap and robots.txt
```

The website has its own `package.json`, `.env` and dependencies; run its scripts from that folder, not from the CRM root.

A concise summary of every platform used — runtime, database, frontend, messaging providers, testing and deployment — is available in [docs/PLATFORMS.md](docs/PLATFORMS.md).

---

## Security notes

* The CRM binds to your LAN so phones can use it. Use a strong admin password and only run it on a trusted network. For public access put HTTPS in front (Cloudflare Tunnel/nginx) and set `COOKIE_SECURE=true`, `TRUST_PROXY=true`.
* Sessions are HttpOnly cookies with a 7-day sliding lifetime; passwords are scrypt-hashed; logins are rate-limited per IP/account; all SQL is parameterised; the public quote page escapes every field and hides internal costs; CSRF tokens protect all writes; the public page is `noindex`.
* NFC cards use unguessable random tokens. The public card and contact download are `noindex, nofollow`, only render while the card is active, rate-limit card views and lead submissions, hash tap IPs with a salt, and never expose the tag UID/registry publicly. Card lead emails include only the submitted details.
* PostgreSQL now requires password authentication for local connections (`.pgdata/pg_hba.conf` uses `scram-sha-256`). The password is in `DATABASE_URL`.
* Don't commit `.env` or `.pgdata` to git (both are ignored). Rotate the admin password before handing the laptop to anyone else.

---

## Known behaviour & limits

* Single-admin design (the `users` table supports a role field for future team accounts, but the UI is built for one owner).
* Quotation links do not currently expire; the validity date is display-only. Deleting the client removes the quote link.
* The quotation is a **quotation**, not a GST tax invoice; it applies a single configurable tax percentage.
* Meta WhatsApp Cloud API requires a verified business and approved templates before business-initiated messages can be delivered; Twilio's sandbox is easier for trials. Preview/one-tap mode needs no API approval.
* Amounts are in INR; the interface timezone is Asia/Kolkata.
* NFC writing in the browser needs **Web NFC** (Chrome on Android). On desktop, copy the card link and use an NFC writing app, then mark the card written. The CRM records the tag UID but does not lock tags; use your NFC app if you need a permanent read-only lock.
* Public NFC card links use `APP_URL`; the phone that taps the tag must be able to reach that host. Keep `APP_URL` on the LAN IP for office use or set it to the public HTTPS URL for client-facing cards.
* Bulk "Mark client completed" archives remaining work without sending per-service completion messages (use individual *Mark complete* buttons when you want the client notified).

---

## Support checklist for handover

1. Sign in and change the admin password.
2. Update **Settings → Business profile** (name, phone, email, website, address, GSTIN, accent colour).
3. Review **Settings → Quotation** defaults and terms.
4. Review the two message templates.
5. Decide on delivery: stay in preview mode (one-tap sending) or configure SMTP/WhatsApp and run a test message from **Settings → Notifications**.
6. Remove sample data from **Settings → Data** before entering real clients.
7. Set `APP_URL` to your LAN IP (or public URL) so quotation links and NFC cards open for clients.
8. Create the first NFC cards under **NFC cards**, write the links to the tags and keep the tag UIDs recorded.
9. Take a first backup (see above) and put a weekly backup reminder in place.
