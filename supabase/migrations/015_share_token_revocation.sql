-- ═══════════════════════════════════════════════════════════════
-- Share token revocation
-- - Ensure share_tokens.revoked_at exists
-- - Public access only when revoked_at IS NULL and not expired
-- - Owner revoke by row id (tokenId) or secret token string
-- Safe to re-run.
-- ═══════════════════════════════════════════════════════════════

-- 1. Column (present since 003 — idempotent)
ALTER TABLE public.share_tokens
  ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_share_tokens_revoked_at
  ON public.share_tokens (revoked_at)
  WHERE revoked_at IS NULL;

COMMENT ON COLUMN public.share_tokens.revoked_at IS
  'Set when the owner revokes the link. NULL = active. Public access requires revoked_at IS NULL.';

-- 2. Validity: not revoked AND not expired
CREATE OR REPLACE FUNCTION public.is_share_token_valid(p_token TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.share_tokens st
    WHERE st.token = p_token
      AND st.revoked_at IS NULL
      AND (st.expires_at IS NULL OR st.expires_at > NOW())
  );
$$;

REVOKE ALL ON FUNCTION public.is_share_token_valid(TEXT) FROM PUBLIC, anon, authenticated;

-- 3. Public manual load — revoked or expired → empty result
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
  IF p_token IS NULL
     OR length(btrim(p_token)) < 8
     OR length(p_token) > 128
     OR p_token !~ '^[A-Za-z0-9_-]+$'
  THEN
    RETURN;
  END IF;

  safe := btrim(p_token);

  IF NOT public.is_share_token_valid(safe) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    m.id,
    m.title,
    m.content,
    m.created_at,
    m.updated_at
  FROM public.manuals m
  INNER JOIN public.share_tokens st ON st.manual_id = m.id
  WHERE st.token = safe
    AND st.revoked_at IS NULL
    AND (st.expires_at IS NULL OR st.expires_at > NOW())
  LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_share_view(p_token TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  IF p_token IS NULL
     OR length(btrim(p_token)) < 8
     OR length(p_token) > 128
     OR p_token !~ '^[A-Za-z0-9_-]+$'
  THEN
    RETURN false;
  END IF;

  UPDATE public.share_tokens
  SET
    view_count = view_count + 1,
    last_viewed_at = NOW()
  WHERE token = btrim(p_token)
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > NOW());

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.get_manual_by_share_token(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_share_view(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_manual_by_share_token(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_share_view(TEXT) TO anon, authenticated;

-- 4. Owner revoke by secret token string (existing)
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

  IF p_token IS NULL
     OR length(btrim(p_token)) < 8
     OR length(p_token) > 128
     OR p_token !~ '^[A-Za-z0-9_-]+$'
  THEN
    RETURN false;
  END IF;

  safe := btrim(p_token);

  UPDATE public.share_tokens
  SET revoked_at = NOW()
  WHERE token = safe
    AND created_by = auth.uid()
    AND revoked_at IS NULL;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

-- 5. Owner revoke by row id (tokenId) — preferred for admin UI
CREATE OR REPLACE FUNCTION public.revoke_share_token_by_id(p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF p_id IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.share_tokens
  SET revoked_at = NOW()
  WHERE id = p_id
    AND created_by = auth.uid()
    AND revoked_at IS NULL;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

-- 6. Extend only active (non-revoked) links — does not un-revoke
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

  days := GREATEST(1, LEAST(COALESCE(p_days, 30), 365));

  IF p_token IS NULL
     OR length(btrim(p_token)) < 8
     OR length(p_token) > 128
     OR p_token !~ '^[A-Za-z0-9_-]+$'
  THEN
    RETURN false;
  END IF;

  safe := btrim(p_token);

  UPDATE public.share_tokens
  SET expires_at =
        GREATEST(COALESCE(expires_at, NOW()), NOW())
        + (days || ' days')::INTERVAL
  WHERE token = safe
    AND created_by = auth.uid()
    AND revoked_at IS NULL;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_share_token(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.revoke_share_token_by_id(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.extend_share_token(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_share_token(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_share_token_by_id(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.extend_share_token(TEXT, INTEGER) TO authenticated;

-- 7. RLS — owners manage rows; public never reads share_tokens.
--    Active public access is ONLY via get_manual_by_share_token
--    (which requires revoked_at IS NULL).

ALTER TABLE public.share_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_tokens FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "share_tokens_select_own" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_insert_own" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_update_own" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_delete_own" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_select_admin" ON public.share_tokens;
DROP POLICY IF EXISTS "Owners can view own share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "Owners can create share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "Owners can update own share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "Owners can delete own share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "Admins can view all share tokens" ON public.share_tokens;

-- Owners see all their tokens (including revoked — for UI history)
CREATE POLICY "share_tokens_select_own"
  ON public.share_tokens
  FOR SELECT
  TO authenticated
  USING (auth.uid() = created_by);

CREATE POLICY "share_tokens_insert_own"
  ON public.share_tokens
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND public.owns_manual(manual_id)
    AND revoked_at IS NULL
  );

-- Owner updates (e.g. set revoked_at via client; prefer revoke_* RPCs)
CREATE POLICY "share_tokens_update_own"
  ON public.share_tokens
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "share_tokens_delete_own"
  ON public.share_tokens
  FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

CREATE POLICY "share_tokens_select_admin"
  ON public.share_tokens
  FOR SELECT
  TO authenticated
  USING (
    COALESCE((auth.jwt() ->> 'user_role') = 'admin', false)
  );

-- No anon grants on share_tokens table
GRANT SELECT, INSERT, UPDATE, DELETE ON public.share_tokens TO authenticated;
