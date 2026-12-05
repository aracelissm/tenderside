-- ═══════════════════════════════════════════════════════════════
-- Tenderside — 019: server-side consent + 18+ record (CLAUDE.md §5)
--
-- WHY THIS EXISTS
-- Signup is open to anyone, and the onboarding consent used to live only in
-- the browser's localStorage, which proves nothing. This adds an append-only
-- record, written with the SERVER clock, of who agreed to what copy and when:
--   · AI disclosure          (§5.1)
--   · Recording consent      (§5.2)
--   · 18+ self-attestation   (§5.4)
--
-- DESIGN
-- · Table `consent_records`: one row per (user, consent copy version).
-- · RLS: a user can SELECT their own rows. There is NO insert/update/delete
--   policy, so signed-in users cannot write or edit rows directly.
-- · The only write path is `record_my_consent(version)` (SECURITY DEFINER),
--   which always records all three agreements for auth.uid() and stamps
--   NOW(). Calling it twice for the same version is a no-op.
-- · EXECUTE is revoked from PUBLIC, anon AND authenticated by name, then
--   granted to authenticated only (see 017 for why PUBLIC alone is not enough).
--
-- HOW TO APPLY
-- Paste into the Supabase SQL editor and run. Do NOT use `supabase db push`,
-- `db reset` or `migration repair`. Atomic and idempotent.
-- The editor may warn "creates a table without RLS": RLS is enabled below in
-- this same script, so "Run and enable RLS" is the safe button.
-- ═══════════════════════════════════════════════════════════════

BEGIN;

CREATE TABLE IF NOT EXISTS public.consent_records (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version               TEXT NOT NULL CHECK (char_length(version) BETWEEN 1 AND 64),
  ai_disclosure         BOOLEAN NOT NULL DEFAULT TRUE,
  recording_consent     BOOLEAN NOT NULL DEFAULT TRUE,
  age_attested_18_plus  BOOLEAN NOT NULL DEFAULT TRUE,
  agreed_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, version)
);

ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "consent_select_own" ON public.consent_records;
CREATE POLICY "consent_select_own"
  ON public.consent_records
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- No INSERT / UPDATE / DELETE policies on purpose, and no table grants for
-- writes: the record is written only by record_my_consent() below.
REVOKE ALL ON public.consent_records FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.consent_records TO authenticated;

CREATE OR REPLACE FUNCTION public.record_my_consent(p_version TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  IF p_version IS NULL OR char_length(p_version) NOT BETWEEN 1 AND 64 THEN
    RAISE EXCEPTION 'invalid consent version' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.consent_records (user_id, version)
  VALUES (auth.uid(), p_version)
  ON CONFLICT (user_id, version) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.record_my_consent(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_my_consent(TEXT) TO authenticated;

COMMIT;

-- ───────────────────────────────────────────────────────────────
-- VERIFY (read-only; run after the block above)
-- Expect: rls_enabled = true, anon_can_execute = false,
--         authenticated_can_execute = true, anon_can_select = false
-- ───────────────────────────────────────────────────────────────
SELECT
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.consent_records'::regclass) AS rls_enabled,
  has_function_privilege('anon', 'public.record_my_consent(text)', 'EXECUTE')          AS anon_can_execute,
  has_function_privilege('authenticated', 'public.record_my_consent(text)', 'EXECUTE') AS authenticated_can_execute,
  has_table_privilege('anon', 'public.consent_records', 'SELECT')                      AS anon_can_select;
