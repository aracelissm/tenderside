-- ═══════════════════════════════════════════════════════════════
-- Share link analytics
-- - Ensure last_viewed_at + view_count on share_tokens
-- - record_share_view increments views and stamps last_viewed_at
-- - list_my_share_tokens for owner dashboard (RLS: own rows only)
-- Safe to re-run.
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.share_tokens
  ADD COLUMN IF NOT EXISTS last_viewed_at TIMESTAMPTZ;

ALTER TABLE public.share_tokens
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_share_tokens_last_viewed_at
  ON public.share_tokens (last_viewed_at DESC NULLS LAST);

CREATE INDEX IF NOT EXISTS idx_share_tokens_created_by_created_at
  ON public.share_tokens (created_by, created_at DESC);

COMMENT ON COLUMN public.share_tokens.last_viewed_at IS
  'Most recent successful recipient open. Updated by record_share_view.';
COMMENT ON COLUMN public.share_tokens.view_count IS
  'Lifetime of successful recipient opens (best-effort).';

-- Track a view only for active (non-revoked, non-expired) tokens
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

REVOKE ALL ON FUNCTION public.record_share_view(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_share_view(TEXT) TO anon, authenticated;

-- Owner list (INVOKER → RLS share_tokens_select_own)
CREATE OR REPLACE FUNCTION public.list_my_share_tokens(p_manual_id UUID DEFAULT NULL)
RETURNS SETOF public.share_tokens
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT *
  FROM public.share_tokens
  WHERE created_by = auth.uid()
    AND (p_manual_id IS NULL OR manual_id = p_manual_id)
  ORDER BY created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_my_share_tokens(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_my_share_tokens(UUID) TO authenticated;
