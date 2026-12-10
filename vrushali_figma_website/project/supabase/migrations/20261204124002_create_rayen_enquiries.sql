/*
# Create Rayen Media enquiries table

1. New Tables
- `enquiries`
- `id` (uuid): unique enquiry identifier.
- `full_name` (text): visitor's name.
- `mobile` (text): visitor's 10-digit mobile number.
- `email` (text): visitor's email address.
- `message` (text): optional project message.
- `service` (text): service selected or General.
- `page_url` (text): page where the enquiry was submitted.
- `utm` (jsonb): optional campaign attribution values.
- `created_at` (timestamptz): submission timestamp.

2. Security
- Row level security is enabled.
- Anonymous visitors may insert enquiries but cannot read, edit, or delete them.
- The table is granted only the INSERT privilege to the browser roles.

3. Important notes
- This is a single-tenant lead capture table and does not contain user accounts.
- Enquiry rows are intentionally write-only from the public website.
*/

CREATE TABLE IF NOT EXISTS public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 80),
  mobile text NOT NULL CHECK (mobile ~ '^[6-9][0-9]{9}$'),
  email text NOT NULL,
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 1000),
  service text NOT NULL DEFAULT 'General',
  page_url text NOT NULL DEFAULT '',
  utm jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.enquiries FROM anon, authenticated;
GRANT INSERT ON TABLE public.enquiries TO anon, authenticated;

DROP POLICY IF EXISTS "Public visitors can create enquiries" ON public.enquiries;
CREATE POLICY "Public visitors can create enquiries"
ON public.enquiries FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Enquiries are not publicly readable" ON public.enquiries;
CREATE POLICY "Enquiries are not publicly readable"
ON public.enquiries FOR SELECT
TO anon, authenticated
USING (false);

DROP POLICY IF EXISTS "Enquiries cannot be edited publicly" ON public.enquiries;
CREATE POLICY "Enquiries cannot be edited publicly"
ON public.enquiries FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Enquiries cannot be deleted publicly" ON public.enquiries;
CREATE POLICY "Enquiries cannot be deleted publicly"
ON public.enquiries FOR DELETE
TO anon, authenticated
USING (false);
