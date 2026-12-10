-- Website enquiries (lead inbox) captured from the public Rayen Media website.
-- Kept separate from client work so website leads can be triaged before becoming clients.

CREATE TABLE IF NOT EXISTS website_leads (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name   text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 80),
  mobile      text NOT NULL,
  email       text NOT NULL,
  message     text NOT NULL DEFAULT '' CHECK (char_length(message) <= 1000),
  service     text NOT NULL DEFAULT 'General',
  page_url    text NOT NULL DEFAULT '',
  utm         jsonb NOT NULL DEFAULT '{}'::jsonb,
  status      text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'archived')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS website_leads_created_idx ON website_leads (created_at DESC);
CREATE INDEX IF NOT EXISTS website_leads_status_idx ON website_leads (status, created_at DESC);

DROP TRIGGER IF EXISTS website_leads_updated_at ON website_leads;
CREATE TRIGGER website_leads_updated_at BEFORE UPDATE ON website_leads
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
