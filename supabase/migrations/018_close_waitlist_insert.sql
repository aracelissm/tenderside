-- ═══════════════════════════════════════════════════════════════
-- Tenderside — 018: close public INSERT on the waitlist table
--
-- WHY
-- The waitlist signup flow was removed before launch and never collected a
-- signup. Migrations 011/012 still let `anon` and `authenticated` INSERT
-- into public.waitlist (the old form needed it). With no form, that grant
-- is only an open write path: anyone holding the public anon key (it ships
-- in the browser bundle) can POST rows straight to Supabase's REST API.
--
-- WHAT THIS DOES (and does not do)
--   - Revokes INSERT from anon + authenticated, drops the public INSERT policy.
--   - Does NOT drop the table, touch any rows, or change the admin
--     SELECT/DELETE policies. Fully reversible: re-run the GRANT and
--     CREATE POLICY from 012 to restore signups.
--   - service_role is unaffected (server-only key; bypasses RLS).
--
-- HOW TO APPLY
-- Paste into the Supabase SQL editor and run. Do NOT use `supabase db push`,
-- `db reset` or `migration repair` (see CLAUDE.md §3.1).
-- Atomic and idempotent: safe to run twice.
-- ═══════════════════════════════════════════════════════════════

BEGIN;

DROP POLICY IF EXISTS "waitlist_insert_public"      ON public.waitlist;
DROP POLICY IF EXISTS "Public can insert into waitlist" ON public.waitlist;

REVOKE INSERT ON public.waitlist FROM anon, authenticated;

COMMIT;

-- ═══════════════════════════════════════════════════════════════
-- VERIFY (read-only). Expected:
--   anon_insert = false, authenticated_insert = false
--   no policy row with cmd = 'INSERT'
--   row_count = the number of rows you had before (nothing was deleted)
-- ═══════════════════════════════════════════════════════════════
SELECT
  has_table_privilege('anon',          'public.waitlist', 'INSERT') AS anon_insert,
  has_table_privilege('authenticated', 'public.waitlist', 'INSERT') AS authenticated_insert,
  (SELECT count(*) FROM public.waitlist)                            AS row_count,
  (SELECT count(*) FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'waitlist'
      AND cmd = 'INSERT')                                           AS insert_policies;
