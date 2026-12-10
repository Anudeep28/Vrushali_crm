-- NFC URL-token cards. The physical tag stores only /c/<token>; all profile
-- data, status and tap analytics live here so cards can be updated/revoked.
CREATE TABLE IF NOT EXISTS nfc_cards (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token       text NOT NULL UNIQUE,
  label       text NOT NULL,
  client_id   uuid REFERENCES clients(id) ON DELETE SET NULL,
  card_type   text NOT NULL DEFAULT 'NTAG215',
  tag_uid     text,
  profile     jsonb NOT NULL DEFAULT '{}'::jsonb,
  status      text NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft', 'active', 'revoked', 'lost')),
  encoded_at  timestamptz,
  locked      boolean NOT NULL DEFAULT false,
  created_by  uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS nfc_cards_status_idx ON nfc_cards (status, created_at DESC);
CREATE INDEX IF NOT EXISTS nfc_cards_client_idx ON nfc_cards (client_id);

CREATE TABLE IF NOT EXISTS nfc_taps (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  card_id    uuid NOT NULL REFERENCES nfc_cards(id) ON DELETE CASCADE,
  tapped_at  timestamptz NOT NULL DEFAULT now(),
  ip_hash    text,
  user_agent text,
  referrer   text
);

CREATE INDEX IF NOT EXISTS nfc_taps_card_idx ON nfc_taps (card_id, tapped_at DESC);

CREATE TABLE IF NOT EXISTS nfc_leads (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id    uuid NOT NULL REFERENCES nfc_cards(id) ON DELETE CASCADE,
  name       text NOT NULL,
  phone      text,
  email      text,
  message    text,
  consent    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS nfc_leads_card_idx ON nfc_leads (card_id, created_at DESC);

DROP TRIGGER IF EXISTS nfc_cards_updated_at ON nfc_cards;
CREATE TRIGGER nfc_cards_updated_at BEFORE UPDATE ON nfc_cards
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
