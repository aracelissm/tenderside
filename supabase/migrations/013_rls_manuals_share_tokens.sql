-- ═══════════════════════════════════════════════════════════════
-- TenderSide — RLS for manuals + share_tokens
-- Production-ready. Safe to re-run.
--
-- Manuals: owners only (SELECT / INSERT / UPDATE / DELETE).
-- Share tokens: creators manage tokens for manuals they own.
-- Public read of a shared manual: ONLY via get_manual_by_share_token()
--   (SECURITY DEFINER). Never open manuals to anon with a bare
--   "any active token exists" EXISTS policy — that would leak every
--   shared manual without requiring the secret token string.
-- Service role bypasses RLS.
-- ═══════════════════════════════════════════════════════════════

-- ── Helpers (policies + insert checks) ────────────────────────
CREATE OR REPLACE FUNCTION public.owns_manual(p_manual_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.manuals m
    WHERE m.id = p_manual_id
      AND m.user_id = auth.uid()
  );
$$;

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

-- Internal helpers: not callable by clients directly
REVOKE ALL ON FUNCTION public.owns_manual(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_share_token_valid(TEXT) FROM PUBLIC, anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- PUBLIC SHARE RPC
-- Resolves a secret token → manual fields for recipients.
-- Returns zero rows if missing / revoked / expired.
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
  -- Basic token shape (aligned with 004 _assert_safe_token if present)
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

-- ═══════════════════════════════════════════════════════════════
-- 1. MANUALS — owner CRUD only
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.manuals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manuals FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own manuals" ON public.manuals;
DROP POLICY IF EXISTS "Users can create own manuals" ON public.manuals;
DROP POLICY IF EXISTS "Users can update own manuals" ON public.manuals;
DROP POLICY IF EXISTS "Users can delete own manuals" ON public.manuals;
DROP POLICY IF EXISTS "Admins can view all manuals" ON public.manuals;
DROP POLICY IF EXISTS "Anyone with valid active share token can view manual" ON public.manuals;
DROP POLICY IF EXISTS "manuals_select_own" ON public.manuals;
DROP POLICY IF EXISTS "manuals_insert_own" ON public.manuals;
DROP POLICY IF EXISTS "manuals_update_own" ON public.manuals;
DROP POLICY IF EXISTS "manuals_delete_own" ON public.manuals;
DROP POLICY IF EXISTS "manuals_select_admin" ON public.manuals;
DROP POLICY IF EXISTS "manuals_select_shared" ON public.manuals;

-- SELECT own
CREATE POLICY "manuals_select_own"
  ON public.manuals
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- INSERT own
CREATE POLICY "manuals_insert_own"
  ON public.manuals
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- UPDATE own
CREATE POLICY "manuals_update_own"
  ON public.manuals
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE own
CREATE POLICY "manuals_delete_own"
  ON public.manuals
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Optional: admins may read all manuals (support). Comment out if not desired.
CREATE POLICY "manuals_select_admin"
  ON public.manuals
  FOR SELECT
  TO authenticated
  USING (
    COALESCE((auth.jwt() ->> 'user_role') = 'admin', false)
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

-- Public does NOT get table-level SELECT on manuals.
-- Recipients call: SELECT * FROM get_manual_by_share_token('<token>');

GRANT SELECT, INSERT, UPDATE, DELETE ON public.manuals TO authenticated;
-- No GRANT on manuals to anon

-- ═══════════════════════════════════════════════════════════════
-- 2. SHARE_TOKENS — creators manage their tokens
--    INSERT only if they own the linked manual
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.share_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_tokens FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can view own share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "Owners can create share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "Owners can update own share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "Owners can delete own share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "Admins can view all share tokens" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_select_own" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_insert_own" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_update_own" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_delete_own" ON public.share_tokens;
DROP POLICY IF EXISTS "share_tokens_select_admin" ON public.share_tokens;

-- SELECT tokens you created
CREATE POLICY "share_tokens_select_own"
  ON public.share_tokens
  FOR SELECT
  TO authenticated
  USING (auth.uid() = created_by);

-- INSERT: must be creator AND own the manual
CREATE POLICY "share_tokens_insert_own"
  ON public.share_tokens
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND public.owns_manual(manual_id)
  );

-- UPDATE: revoke / extend expiry (still "manage")
CREATE POLICY "share_tokens_update_own"
  ON public.share_tokens
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

-- DELETE tokens you created
CREATE POLICY "share_tokens_delete_own"
  ON public.share_tokens
  FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- Optional: admins may list all tokens
CREATE POLICY "share_tokens_select_admin"
  ON public.share_tokens
  FOR SELECT
  TO authenticated
  USING (
    COALESCE((auth.jwt() ->> 'user_role') = 'admin', false)
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.share_tokens TO authenticated;
-- No GRANT on share_tokens to anon (token secret never enumerable)

-- ═══════════════════════════════════════════════════════════════
-- Access matrix
--
-- manuals
--   anon:           — (use get_manual_by_share_token)
--   authenticated:  own CRUD
--   admin:          + SELECT all
--   service role:   full (RLS bypass)
--
-- share_tokens
--   anon:           — (use RPCs only)
--   authenticated:  own SELECT/INSERT/UPDATE/DELETE
--                   (INSERT requires owns_manual)
--   admin:          + SELECT all
--   service role:   full
--
-- Public share flow:
--   SELECT * FROM get_manual_by_share_token('abc…');
--   SELECT record_share_view('abc…');
-- ═══════════════════════════════════════════════════════════════
