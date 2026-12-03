-- ═══════════════════════════════════════════════════════════════
-- Tenderside — 017: lock down SECURITY DEFINER RPC access
--
-- WHY THIS EXISTS
-- Earlier migrations ran `REVOKE ... FROM PUBLIC`, but Supabase's default
-- privileges grant EXECUTE on new public-schema functions to `anon` and
-- `authenticated` DIRECTLY (not through PUBLIC). Revoking from PUBLIC
-- therefore never removed those grants, which is exactly what the
-- security advisor flags. Here we revoke from each role by name, then
-- grant back only what the app calls.
--
-- HOW TO APPLY
-- Paste into the Supabase SQL editor and run. Do NOT use
-- `supabase db push` / `db reset` / `migration repair` (remote migration
-- version IDs differ from these local files).
-- Atomic: any error rolls the whole thing back.
-- Idempotent: safe to run twice.
--
-- NOT TOUCHED (deliberately): service_role keeps its default grants (the
-- server-only admin key, trusted); owns_manual / is_share_token_valid
-- (already revoked from anon + authenticated by migrations 013-015);
-- the SECURITY INVOKER RPCs (list_my_manuals, get_my_manual, etc.), which
-- the advisor does not flag because RLS governs them.
-- ═══════════════════════════════════════════════════════════════

BEGIN;

-- ───────────────────────────────────────────────────────────────
-- A. Public share pages: anon AND authenticated
--
-- lib/db/share.ts calls both RPCs through the cookie-based server
-- client. A signed-out recipient runs as `anon`; a signed-in user
-- opening a link (including the sender previewing their own) runs as
-- `authenticated`. Both roles need EXECUTE or one of them gets a broken
-- share page. Both functions validate the token internally.
-- ───────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.get_manual_by_share_token(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_share_view(TEXT)         FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_manual_by_share_token(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_share_view(TEXT)         TO anon, authenticated;

-- ───────────────────────────────────────────────────────────────
-- B. Sender actions: authenticated ONLY
--
-- lib/db/share-tokens.ts calls these for a signed-in owner. A signed-out
-- caller has no business creating, extending or revoking links.
-- ───────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.create_share_token(UUID, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.extend_share_token(TEXT, INTEGER)     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.revoke_share_token(TEXT)              FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.revoke_share_token_by_id(UUID)        FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_share_token(UUID, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.extend_share_token(TEXT, INTEGER)     TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_share_token(TEXT)              TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_share_token_by_id(UUID)        TO authenticated;

-- ───────────────────────────────────────────────────────────────
-- C. is_admin(): authenticated ONLY
--
-- Called from RLS policies on profiles, waitlist and admin_logs. Every
-- one of those policies is `TO authenticated`, so Postgres never
-- evaluates is_admin() for anon. Policy expressions run with the
-- querying role's privileges, so authenticated must keep EXECUTE.
-- ───────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ───────────────────────────────────────────────────────────────
-- D. Trigger functions: nobody
--
-- handle_new_user / handle_user_email_update run from triggers on
-- auth.users. Postgres checks EXECUTE when a trigger is created, not each
-- time it fires, so removing API grants does not affect signup or email
-- sync. They are SECURITY DEFINER, so leaving them callable as an RPC
-- would be a privilege-escalation surface for no benefit.
-- ───────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.handle_new_user()         FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_user_email_update() FROM PUBLIC, anon, authenticated;

-- ───────────────────────────────────────────────────────────────
-- E. Custom Access Token hook: supabase_auth_admin ONLY
--
-- Only Supabase Auth invokes this while minting a JWT. The existing
-- SELECT grant on public.profiles and its RLS policy for
-- supabase_auth_admin (migration 005/012) are left exactly as they are.
-- search_path is pinned; the body only uses public.profiles and
-- built-in jsonb functions, so behaviour is unchanged.
-- ───────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.custom_access_token_hook(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.custom_access_token_hook(jsonb) TO supabase_auth_admin;

ALTER FUNCTION public.custom_access_token_hook(jsonb) SET search_path = public;

-- ───────────────────────────────────────────────────────────────
-- F. Pin search_path on the updated_at trigger function
-- ───────────────────────────────────────────────────────────────
ALTER FUNCTION public.set_manuals_updated_at() SET search_path = public;

COMMIT;

-- ═══════════════════════════════════════════════════════════════
-- VERIFY (read-only). Run after the block above. Expected:
--   get_manual_by_share_token / record_share_view : anon=t  authenticated=t
--   create/extend/revoke*, is_admin               : anon=f  authenticated=t
--   handle_new_user / handle_user_email_update    : anon=f  authenticated=f
--   custom_access_token_hook                      : anon=f  authenticated=f  auth_admin=t
-- ═══════════════════════════════════════════════════════════════
SELECT
  p.oid::regprocedure                                   AS function,
  has_function_privilege('anon',               p.oid, 'EXECUTE') AS anon,
  has_function_privilege('authenticated',      p.oid, 'EXECUTE') AS authenticated,
  has_function_privilege('supabase_auth_admin', p.oid, 'EXECUTE') AS auth_admin,
  p.proconfig                                           AS fixed_config
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'get_manual_by_share_token', 'record_share_view',
    'create_share_token', 'extend_share_token',
    'revoke_share_token', 'revoke_share_token_by_id',
    'is_admin', 'handle_new_user', 'handle_user_email_update',
    'custom_access_token_hook', 'set_manuals_updated_at'
  )
ORDER BY p.proname;
