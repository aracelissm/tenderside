-- ═══════════════════════════════════════════════════════════════
-- Tenderside — 021: let signed-in users run the validation helpers their
-- own RPCs call
--
-- WHAT WAS BROKEN
-- Migration 009 revoked EXECUTE on the `_assert_*` helpers from `authenticated`.
-- But the owner-facing RPCs below are SECURITY INVOKER, so they call those
-- helpers AS the signed-in user and failed with:
--   permission denied for function _assert_authenticated
-- Affected for every real user: list_my_manuals, get_my_manual,
-- upsert_my_manual, update_my_manual_section (also needs _assert_section_key)
-- and list_my_share_tokens. The share screen could never list or create links.
--
-- THE FIX (smallest that works)
-- Grant EXECUTE to `authenticated` ONLY on the two pure helpers:
--   · _assert_authenticated() — returns auth.uid() or raises if signed out
--   · _assert_section_key(text) — checks a key matches ^[a-z][a-z0-9_]{0,63}$
-- Neither reads or writes any table, so exposing them leaks nothing.
-- NOT granted (deliberately): `anon` on anything; _assert_admin();
-- _assert_safe_token() (only SECURITY DEFINER functions call it, and those run
-- as the function owner, so they never needed it).
--
-- HOW TO APPLY: paste into the Supabase SQL editor and run. Do NOT use
-- `supabase db push` / `db reset` / `migration repair`. Atomic and idempotent.
-- ═══════════════════════════════════════════════════════════════

BEGIN;

GRANT EXECUTE ON FUNCTION public._assert_authenticated()  TO authenticated;
GRANT EXECUTE ON FUNCTION public._assert_section_key(TEXT) TO authenticated;

COMMIT;

-- ───────────────────────────────────────────────────────────────
-- VERIFY (read-only; run after the block above)
-- Expect: auth_ok = true, section_key_ok = true,
--         anon_auth = false, admin_helper_authenticated = false
-- ───────────────────────────────────────────────────────────────
SELECT
  has_function_privilege('authenticated', 'public._assert_authenticated()',   'EXECUTE') AS auth_ok,
  has_function_privilege('authenticated', 'public._assert_section_key(text)', 'EXECUTE') AS section_key_ok,
  has_function_privilege('anon',          'public._assert_authenticated()',   'EXECUTE') AS anon_auth,
  has_function_privilege('authenticated', 'public._assert_admin()',           'EXECUTE') AS admin_helper_authenticated;
