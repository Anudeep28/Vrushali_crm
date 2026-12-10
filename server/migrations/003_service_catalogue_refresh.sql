-- Refresh the service catalogue to the studio's current 17-service list.
-- Existing system services that are no longer offered stay in the table but are
-- hidden (archived), so any historical client-service rows keep their names/IDs.

UPDATE services_catalog
SET is_active = false
WHERE is_system = true;

INSERT INTO services_catalog (name, category, is_system, is_active, sort_order)
VALUES
  ('Instagram', 'Social Media', true, true, 10),
  ('Facebook', 'Social Media', true, true, 20),
  ('LinkedIn', 'Social Media', true, true, 30),
  ('YouTube', 'Social Media', true, true, 40),
  ('Twitter', 'Social Media', true, true, 50),
  ('Google Business', 'Local & Search', true, true, 60),
  ('Account', 'Social Media', true, true, 70),
  ('Logo', 'Branding', true, true, 80),
  ('Website', 'Web', true, true, 90),
  ('NFC Cards', 'Print & Tech', true, true, 100),
  ('SCO', 'Search', true, true, 110),
  ('Gifts', 'Merchandise', true, true, 120),
  ('Flyers', 'Print', true, true, 130),
  ('Video Shoot/Editing', 'Creative', true, true, 140),
  ('Meta Ads', 'Paid Ads', true, true, 150),
  ('CRM Webapp', 'Web', true, true, 160),
  ('AI Films/Shorts', 'Creative', true, true, 170)
ON CONFLICT (lower(name)) DO UPDATE SET
  category = EXCLUDED.category,
  is_system = true,
  is_active = true,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();
