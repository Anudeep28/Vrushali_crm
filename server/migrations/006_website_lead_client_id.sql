-- Client-generated idempotency key for website enquiries. The public form may
-- retry a request if the browser loses the response, so the same submission is
-- only stored once. Direct/API submissions may leave this null.

ALTER TABLE website_leads ADD COLUMN IF NOT EXISTS client_lead_id text;

CREATE UNIQUE INDEX IF NOT EXISTS website_leads_client_lead_id_idx
  ON website_leads (client_lead_id);
