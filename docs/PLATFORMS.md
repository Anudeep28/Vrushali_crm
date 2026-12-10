# Platforms Used to Build the Vrushali Digital CRM

The CRM is a self-hosted web application for a digital marketing studio. It runs on a Windows laptop and uses PostgreSQL, with no external SaaS required.

**Application platform**
- **Node.js 22** – runtime for the web server, background notification worker and PDF generation.
- **Express 4** – REST API, routing, static hosting, security middleware and error handling.
- **node-postgres (`pg`)** – connection pooling, transactions and parameterised SQL.

**Data platform**
- **PostgreSQL 17** – clients, work items, software subscriptions, quotations, sessions, notifications and settings. Uses SQL migrations, constraints, generated money totals, JSONB settings and row-level queue locking.
- Local cluster on port 5434 with `scram-sha-256`; can point at hosted PostgreSQL via `DATABASE_URL`.

**Frontend platform**
- **HTML5, CSS3 and native JavaScript ES modules** – responsive single-page app with hash routing. No React, bundler or build step.
- Design tokens and print CSS provide desktop, tablet and mobile layouts plus a client-facing quotation page.

**Security and documents**
- **Node crypto/scrypt**, database-backed sessions, CSRF protection, rate limiting, CSP headers and **Zod** validation.
- **PDFKit** – branded, paginated A4 quotation PDFs.

**Messaging platforms**
- **Nodemailer/SMTP** or **Resend** for email.
- **Meta WhatsApp Cloud API**, **Twilio** or one-tap **wa.me** links for WhatsApp.
- In-process queue with retries and delivery logs; preview mode is the safe default.

**Development and deployment**
- **npm, PowerShell and Chrome DevTools Protocol** – dependency management, API tests, browser end-to-end tests and responsive screenshots.
- **DeepSeek Harness** – AI-assisted environment used for design, implementation and QA.
- Deploy on a laptop/LAN, behind **Cloudflare Tunnel**, or on an **Ubuntu VPS with nginx/systemd**; managed PostgreSQL supported.
