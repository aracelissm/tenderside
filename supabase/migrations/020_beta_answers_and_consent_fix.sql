-- ═══════════════════════════════════════════════════════════════
-- Tenderside — 020: beta questionnaire answers + consent record fix
--
-- 1) `beta_answers`: one row per (user, question). Answers save as the person
--    goes, so they can pause and come back.
--    RLS: a user can read, write, change and DELETE only their own rows.
--    (Deleting your own answers backs up the "it's yours" promise on /begin.)
--    No admin read policy. The founder can still read rows through the
--    service role / SQL editor; the app never exposes them to other users.
--
-- 2) The beta flow is a plain questionnaire with no AI chat, so the consent
--    screen no longer shows an AI disclosure. The `ai_disclosure` column in
--    `consent_records` (019) defaulted to TRUE, which would record something
--    that wasn't shown. New rows now default to FALSE. Existing rows are left
--    alone (they saw the earlier copy).
--
-- HOW TO APPLY: paste into the Supabase SQL editor and run. Do NOT use
-- `supabase db push` / `db reset` / `migration repair`. Atomic and idempotent.
-- If the editor warns "creates a table without RLS", RLS is enabled below in
-- this same script, so "Run and enable RLS" is the safe button.
-- ═══════════════════════════════════════════════════════════════

BEGIN;

-- ── 1. beta_answers ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.beta_answers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id  TEXT NOT NULL CHECK (question_id ~ '^b[1-9]$'),
  picks        TEXT[] NOT NULL DEFAULT '{}'
               CHECK (cardinality(picks) <= 10),
  free_text    TEXT NOT NULL DEFAULT ''
               CHECK (char_length(free_text) <= 4000),
  skipped      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, question_id)
);

ALTER TABLE public.beta_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beta_answers FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "beta_answers_select_own" ON public.beta_answers;
DROP POLICY IF EXISTS "beta_answers_insert_own" ON public.beta_answers;
DROP POLICY IF EXISTS "beta_answers_update_own" ON public.beta_answers;
DROP POLICY IF EXISTS "beta_answers_delete_own" ON public.beta_answers;

CREATE POLICY "beta_answers_select_own" ON public.beta_answers
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "beta_answers_insert_own" ON public.beta_answers
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "beta_answers_update_own" ON public.beta_answers
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "beta_answers_delete_own" ON public.beta_answers
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

REVOKE ALL ON public.beta_answers FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.beta_answers TO authenticated;

-- Keep updated_at honest on every change.
CREATE OR REPLACE FUNCTION public.touch_beta_answers_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS beta_answers_touch ON public.beta_answers;
CREATE TRIGGER beta_answers_touch
  BEFORE UPDATE ON public.beta_answers
  FOR EACH ROW EXECUTE FUNCTION public.touch_beta_answers_updated_at();

-- ── 2. consent: don't record an AI disclosure that wasn't shown ──
ALTER TABLE public.consent_records
  ALTER COLUMN ai_disclosure SET DEFAULT FALSE;

COMMIT;

-- ───────────────────────────────────────────────────────────────
-- VERIFY (read-only; run after the block above)
-- Expect: rls_enabled = true, anon_can_select = false,
--         authenticated_can_select = true, ai_default = 'false'
-- ───────────────────────────────────────────────────────────────
SELECT
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.beta_answers'::regclass) AS rls_enabled,
  has_table_privilege('anon', 'public.beta_answers', 'SELECT')                      AS anon_can_select,
  has_table_privilege('authenticated', 'public.beta_answers', 'SELECT')             AS authenticated_can_select,
  (SELECT column_default FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'consent_records'
      AND column_name = 'ai_disclosure')                                            AS ai_default;
