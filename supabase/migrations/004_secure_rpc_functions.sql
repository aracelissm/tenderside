-- TenderSide: harden security-definer RPCs
-- Run after 003_manuals_share_tokens_rls.sql

-- ═══════════════════════════════════════════════════════════════
-- 1. Revoke broad PUBLIC access (default on many installs)
-- ═══════════════════════════════════════════════════════════════

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.owns_manual(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_share_token_valid(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_manual_by_share_token(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_share_view(TEXT) FROM PUBLIC;

-- Internal helpers: only callable by other definer functions / postgres
-- (not exposed to PostgREST clients)
REVOKE ALL ON FUNCTION public.is_admin() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.owns_manual(UUID) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.is_share_token_valid(TEXT) FROM anon, authenticated;

-- Public-facing share helpers only
GRANT EXECUTE ON FUNCTION public.get_manual_by_share_token(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_share_view(TEXT) TO anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 2. Token format guard
--    Rejects empty / oversized / non-printable payloads early
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public._assert_safe_token(p_token TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
STRICT
SET search_path = public
AS $$
BEGIN
  IF p_token IS NULL THEN
    RAISE EXCEPTION 'invalid_token' USING ERRCODE = '22023';
  END IF;

  -- Strip whitespace; reject if that changes length meaningfully
  IF length(p_token) <> length(btrim(p_token)) THEN
    RAISE EXCEPTION 'invalid_token' USING ERRCODE = '22023';
  END IF;

  -- Reasonable bounds (our tokens are ~10–32 chars)
  IF length(p_token) < 8 OR length(p_token) > 128 THEN
    RAISE EXCEPTION 'invalid_token' USING ERRCODE = '22023';
  END IF;

  -- Allow URL-safe token alphabet only
  IF p_token !~ '^[A-Za-z0-9_-]+$' THEN
    RAISE EXCEPTION 'invalid_token' USING ERRCODE = '22023';
  END IF;

  RETURN p_token;
END;
$$;

REVOKE ALL ON FUNCTION public._assert_safe_token(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public._assert_safe_token(TEXT) FROM anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 3. Hardened is_admin / owns_manual (no EXECUTE for clients)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.owns_manual(p_manual_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.manuals
    WHERE id = p_manual_id
      AND user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.owns_manual(UUID) FROM PUBLIC, anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 4. Hardened is_share_token_valid (internal only)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.is_share_token_valid(p_token TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe TEXT;
BEGIN
  BEGIN
    safe := public._assert_safe_token(p_token);
  EXCEPTION WHEN others THEN
    RETURN false;
  END;

  RETURN EXISTS (
    SELECT 1
    FROM public.share_tokens
    WHERE token = safe
      AND revoked_at IS NULL
      AND (expires_at IS NULL OR expires_at > NOW())
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_share_token_valid(TEXT) FROM PUBLIC, anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 5. get_manual_by_share_token — public RPC, minimal surface
--    - Validates token shape
--    - Returns only non-sensitive columns
--    - Does NOT reveal owner identity / answers / emails
--    - Empty set on any failure (no error leakage)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.get_manual_by_share_token(p_token TEXT)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe TEXT;
BEGIN
  -- Invalid format → empty result (same as not found)
  BEGIN
    safe := public._assert_safe_token(p_token);
  EXCEPTION WHEN others THEN
    RETURN;
  END;

  RETURN QUERY
  SELECT
    m.id,
    m.title,
    m.content,
    m.created_at,
    m.updated_at
  FROM public.manuals m
  INNER JOIN public.share_tokens st
    ON st.manual_id = m.id
  WHERE st.token = safe
    AND st.revoked_at IS NULL
    AND (st.expires_at IS NULL OR st.expires_at > NOW())
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_manual_by_share_token(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_manual_by_share_token(TEXT) TO anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 6. record_share_view — public RPC, write-minimal
--    - Validates token
--    - Updates only view_count + last_viewed_at
--    - Returns boolean; no row data leaked
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.record_share_view(p_token TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe TEXT;
  updated_count INTEGER;
BEGIN
  BEGIN
    safe := public._assert_safe_token(p_token);
  EXCEPTION WHEN others THEN
    RETURN false;
  END;

  UPDATE public.share_tokens
  SET
    view_count = view_count + 1,
    last_viewed_at = NOW()
  WHERE token = safe
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > NOW());

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.record_share_view(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_share_view(TEXT) TO anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 7. Optional: owner-only RPC to create a share token safely
--    Ensures caller owns the manual (belt + suspenders vs RLS)
-- ═══════════════════════════════════════════════════════════════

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

  -- 22-char URL-safe token
  new_token := encode(gen_random_bytes(16), 'base64');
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

REVOKE ALL ON FUNCTION public.create_share_token(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_share_token(UUID, TIMESTAMPTZ) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 8. Owner revoke + extend (no client UPDATE needed if preferred)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.revoke_share_token(p_token TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe TEXT;
  updated_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  BEGIN
    safe := public._assert_safe_token(p_token);
  EXCEPTION WHEN others THEN
    RETURN false;
  END;

  UPDATE public.share_tokens
  SET revoked_at = NOW()
  WHERE token = safe
    AND created_by = auth.uid()
    AND revoked_at IS NULL;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

CREATE OR REPLACE FUNCTION public.extend_share_token(
  p_token TEXT,
  p_days INTEGER DEFAULT 30
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe TEXT;
  updated_count INTEGER;
  days INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  -- Clamp extension window
  days := GREATEST(1, LEAST(COALESCE(p_days, 30), 365));

  BEGIN
    safe := public._assert_safe_token(p_token);
  EXCEPTION WHEN others THEN
    RETURN false;
  END;

  UPDATE public.share_tokens
  SET
    expires_at = GREATEST(COALESCE(expires_at, NOW()), NOW()) + (days || ' days')::INTERVAL,
    revoked_at = NULL
  WHERE token = safe
    AND created_by = auth.uid();

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_share_token(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.extend_share_token(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_share_token(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.extend_share_token(TEXT, INTEGER) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 9. Ensure pgcrypto for gen_random_bytes (token generation)
-- ═══════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS pgcrypto;
