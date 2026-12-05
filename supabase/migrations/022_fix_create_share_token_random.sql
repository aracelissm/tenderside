-- ═══════════════════════════════════════════════════════════════
-- Tenderside — 022: make create_share_token find gen_random_bytes
--
-- WHAT WAS BROKEN
-- create_share_token (004) calls gen_random_bytes(16). On Supabase that
-- function lives in the `extensions` schema, but the function is pinned to
-- `SET search_path = public`, so every call failed with:
--   function gen_random_bytes(integer) does not exist  (42883)
-- No share link could ever be created.
--
-- THE FIX
-- Same function, same behaviour (22-char URL-safe token from 16 random bytes =
-- 128 bits, owner-only, SECURITY DEFINER), but the random bytes come from the
-- fully qualified `extensions.gen_random_bytes`. search_path stays `public`.
-- pgcrypto is created in `extensions` only if missing (no-op if present).
--
-- Grants are restated per 017: revoked from PUBLIC, anon and authenticated by
-- name, then granted to authenticated only.
--
-- HOW TO APPLY: paste into the Supabase SQL editor and run. Do NOT use
-- `supabase db push` / `db reset` / `migration repair`. Atomic and idempotent.
-- ═══════════════════════════════════════════════════════════════

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.create_share_token(
  p_manual_id UUID,
  p_expires_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  token TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_token TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  IF NOT public.owns_manual(p_manual_id) THEN
    RAISE EXCEPTION 'not_owner' USING ERRCODE = '42501';
  END IF;

  -- 22-char URL-safe token from 128 random bits
  new_token := encode(extensions.gen_random_bytes(16), 'base64');
  new_token := replace(replace(replace(new_token, '+', '-'), '/', '_'), '=', '');
  new_token := substr(new_token, 1, 22);

  RETURN QUERY
  INSERT INTO public.share_tokens (token, manual_id, created_by, expires_at)
  VALUES (new_token, p_manual_id, auth.uid(), p_expires_at)
  RETURNING
    share_tokens.id,
    share_tokens.token,
    share_tokens.expires_at,
    share_tokens.created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.create_share_token(UUID, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_share_token(UUID, TIMESTAMPTZ) TO authenticated;

COMMIT;

-- ───────────────────────────────────────────────────────────────
-- VERIFY (read-only; run after the block above)
-- Expect: random_ok = true, uses_extensions = true,
--         anon_can_execute = false, authenticated_can_execute = true
-- ───────────────────────────────────────────────────────────────
SELECT
  (SELECT length(extensions.gen_random_bytes(16)) = 16)                                   AS random_ok,
  (SELECT pg_get_functiondef('public.create_share_token(uuid,timestamptz)'::regprocedure)
          LIKE '%extensions.gen_random_bytes%')                                           AS uses_extensions,
  has_function_privilege('anon', 'public.create_share_token(uuid,timestamptz)', 'EXECUTE')          AS anon_can_execute,
  has_function_privilege('authenticated', 'public.create_share_token(uuid,timestamptz)', 'EXECUTE') AS authenticated_can_execute;
