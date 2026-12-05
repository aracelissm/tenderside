-- ═══════════════════════════════════════════════════════════════
-- Tenderside — 023: share links stop working when the beta ends
--
-- The beta runs 6 weeks from launch (Sun Dec 6, 2026, 7pm ET) and ends
-- Sun Jan 17, 2027 at 7pm ET = 2027-01-18 00:00:00 UTC.
-- After that moment no share link may work.
--
-- WHY IN THE DATABASE
-- The public share RPCs are callable directly by anyone who holds a token, so
-- an app-only check could be bypassed. Here the expiry itself is clamped:
--   · a trigger forces share_tokens.expires_at <= the cutoff on every insert
--     or expiry change (so "no expiry" and "extend" can never pass it);
--   · every existing link is clamped now.
-- The existing token checks (get_manual_by_share_token / record_share_view)
-- already refuse expired tokens, so nothing else changes.
--
-- AFTER THE BETA (when you want links to be able to last again): drop the
-- trigger  DROP TRIGGER share_tokens_beta_cutoff ON public.share_tokens;
--
-- HOW TO APPLY: paste into the Supabase SQL editor and run. Do NOT use
-- `supabase db push` / `db reset` / `migration repair`. Atomic and idempotent.
-- ═══════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public.clamp_share_expiry_to_beta_end()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  cutoff CONSTANT TIMESTAMPTZ := TIMESTAMPTZ '2027-01-18 00:00:00+00';
BEGIN
  IF NEW.expires_at IS NULL OR NEW.expires_at > cutoff THEN
    NEW.expires_at := cutoff;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.clamp_share_expiry_to_beta_end() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS share_tokens_beta_cutoff ON public.share_tokens;
CREATE TRIGGER share_tokens_beta_cutoff
  BEFORE INSERT OR UPDATE OF expires_at ON public.share_tokens
  FOR EACH ROW EXECUTE FUNCTION public.clamp_share_expiry_to_beta_end();

-- Clamp links that already exist (fires the trigger for each row it changes).
UPDATE public.share_tokens
SET expires_at = TIMESTAMPTZ '2027-01-18 00:00:00+00'
WHERE expires_at IS NULL OR expires_at > TIMESTAMPTZ '2027-01-18 00:00:00+00';

COMMIT;

-- ───────────────────────────────────────────────────────────────
-- VERIFY (read-only; run after the block above)
-- Expect: trigger_exists = true, links_past_cutoff = 0
-- ───────────────────────────────────────────────────────────────
SELECT
  EXISTS (SELECT 1 FROM pg_trigger
          WHERE tgname = 'share_tokens_beta_cutoff'
            AND tgrelid = 'public.share_tokens'::regclass
            AND NOT tgisinternal)                                   AS trigger_exists,
  (SELECT count(*) FROM public.share_tokens
    WHERE expires_at IS NULL
       OR expires_at > TIMESTAMPTZ '2027-01-18 00:00:00+00')        AS links_past_cutoff;
