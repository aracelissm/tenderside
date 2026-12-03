-- ═══════════════════════════════════════════════════════════════
-- Share token expiration
-- - Ensure share_tokens.expires_at exists
-- - Public manual access only when token is non-revoked & non-expired
-- - create_share_token remains the owner write path
-- Safe to re-run.
-- ═══════════════════════════════════════════════════════════════

-- 1. Column (already present from 003 — idempotent)
ALTER TABLE public.share_tokens
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_share_tokens_expires_at
  ON public.share_tokens (expires_at)
  WHERE revoked_at IS NULL;

COMMENT ON COLUMN public.share_tokens.expires_at IS
  'When the link stops working. NULL = no expiry. Valid = revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now()).';

-- 2. Validity helper (strict: not revoked, not expired)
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

-- 3. Public read: only non-expired, non-revoked tokens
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

  -- Fail closed for revoked / expired / unknown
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

-- 4. RLS: no public table SELECT on manuals / share_tokens.
--    Recipients must use get_manual_by_share_token (expiration enforced above).
--    Re-assert owner policies and drop any leaky "any token exists" policy.

ALTER TABLE public.manuals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manuals FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone with valid active share token can view manual" ON public.manuals;
DROP POLICY IF EXISTS "manuals_select_shared" ON public.manuals;

-- (Owner CRUD policies are defined in 007 / 013 — not duplicated here.)

ALTER TABLE public.share_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_tokens FORCE ROW LEVEL SECURITY;

-- No anon SELECT/INSERT on share_tokens — secret tokens stay non-enumerable.
