-- ═══════════════════════════════════════════════════════════════
-- Waitlist table + RLS
-- Public can INSERT. Only admins can SELECT/DELETE.
-- Service role bypasses RLS automatically (no policy needed).
-- Safe to re-run.
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT waitlist_email_unique UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_waitlist_created_at
  ON public.waitlist (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_waitlist_email
  ON public.waitlist (email);

-- ── RLS ───────────────────────────────────────────────────────
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist FORCE ROW LEVEL SECURITY;

-- Drop prior policy names (002 / 007 / ad-hoc) so this file is authoritative
DROP POLICY IF EXISTS "Public can insert into waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "Admins can view waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "Admins can delete from waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_insert_public" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_select_admin" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_delete_admin" ON public.waitlist;

-- Anyone (anon signup form + authenticated) may join the list
CREATE POLICY "waitlist_insert_public"
  ON public.waitlist
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    email IS NOT NULL
    AND length(trim(email)) > 0
    AND length(email) <= 254
  );

-- Only admins may read (JWT custom claim from profiles.role)
CREATE POLICY "waitlist_select_admin"
  ON public.waitlist
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- Only admins may delete (admin console)
CREATE POLICY "waitlist_delete_admin"
  ON public.waitlist
  FOR DELETE
  TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- No public SELECT / UPDATE
-- Service role: full access (bypasses RLS)

GRANT INSERT ON public.waitlist TO anon, authenticated;
GRANT SELECT, DELETE ON public.waitlist TO authenticated;
