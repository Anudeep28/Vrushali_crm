# Rayen Media website + Vrushali CRM

The website is a Vite + React + TypeScript SPA with a statically prerendered SEO layer.
The CRM is a separate Node/PostgreSQL application in the parent folder
(`..\..`). They run on the same computer and link through the
"CRM Login" button in the website header, footer and mobile menu.

## Website enquiry flow

1. The visitor submits the enquiry form.
2. The lead is saved to Supabase (primary store).
3. A copy is posted to the CRM at `/api/public/website-lead`; it appears in
   **CRM → Website leads**. The CRM emails the owner through its configured email
   provider (`EMAIL_MODE`; preview mode logs the message until SMTP/Resend
   credentials are added). `LEAD_NOTIFY_EMAIL` controls the recipient.
4. Leads can be triaged (new / contacted / archived) and exported as CSV from the CRM.

If the CRM is unreachable, the form still succeeds through Supabase and the CRM
copy is **queued in this browser's local storage**. The website retries it when
the visitor next opens the site, comes back online, or returns to the tab. The
same submission id is sent with each retry, so the CRM stores it only once.

If the CRM remains unreachable, the enquiry still exists in Supabase
(`enquiries` table) and can be copied into the CRM manually or imported with a
service-role key. Check **CRM → Website leads** before assuming a lead was lost.

## Run the website locally

```powershell
npm install
npm run dev
```

Open http://localhost:5173 (or the LAN URL Vite prints).

## Analytics consent

The site loads no analytics scripts until the visitor chooses **Allow analytics**
on the consent banner. Configure a GA4 measurement ID or GTM container in `.env`:

```dotenv
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
# or
VITE_GTM_ID=GTM-XXXXXXX
```

The banner only appears when one of those values is set. Visitors can change
their choice any time from **Analytics settings** in the footer. Consent is
stored in local storage; the privacy page explains the data use.

## Production build

1. Set the public website URL in `.env`:

   ```dotenv
   VITE_SITE_URL=http://192.168.0.216:5173
   # Optional when the CRM is on another host/domain:
   # VITE_CRM_URL=https://crm.example.com/login
   ```

2. Build and serve:

   ```powershell
   npm run build
   npm run serve
   ```

`npm run build` does three things:

- `vite build` → client bundle in `dist/`
- `vite build --ssr src/entry-server.tsx` → server renderer in `.prerender/`
- `scripts/prerender.mjs` → static HTML for every known route, `sitemap.xml`, `robots.txt`

The route list and per-page titles/descriptions live in
[`src/seo/routes.json`](src/seo/routes.json). Add a route there when adding a new
page; the prerender step uses the same metadata for canonical, Open Graph,
Twitter and sitemap entries.

`npm run serve` serves `dist/` correctly for clean URLs such as `/about` and
`/services/seo-services` (it falls back to the prerendered route files). The
server uses port `5173` by default; set `$env:PORT` and `$env:HOST` to change it.

## CRM login

The website does not contain the CRM. The "CRM Login" link points to:

1. `VITE_CRM_URL` when configured, otherwise
2. the same host as the website on port `3000` (the CRM's default local/LAN port).

Start the CRM from the parent folder:

```powershell
cd ..\..
npm run db:start
npm run setup
npm start
```

- CRM: http://localhost:3000/login
- Website: http://localhost:5173
- On another device on the same Wi-Fi, replace `localhost` with the computer's LAN IP.

The CRM service catalogue has 17 pre-built services:
Instagram, Facebook, LinkedIn, YouTube, Twitter, Google Business, Account, Logo,
Website, NFC Cards, SCO, Gifts, Flyers, Video Shoot/Editing, Meta Ads, CRM Webapp
and AI Films/Shorts.

## Other scripts

- `npm run build:only` — client build without prerender (debugging)
- `npm run prerender` — regenerate route HTML/sitemap from the last client build
- `npm run typecheck`
- `npm run lint`
