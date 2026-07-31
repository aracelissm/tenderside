-- TenderSide: manuals + share_tokens + full RLS
-- Run after 001 and 002

-- ═══════════════════════════════════════════════════════════════
-- TABLES
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.manuals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'My Human Manual',
  -- Structured sections: { "communication": "...", "safety": "...", ... }
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Raw questionnaire answers used for generation / re-generation
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_manuals_user_id ON public.manuals(user_id);
CREATE INDEX IF NOT EXISTS idx_manuals_updated_at ON public.manuals(updated_at DESC);

CREATE TABLE IF NOT EXISTS public.share_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT NOT NULL UNIQUE,
  manual_id UUID NOT NULL REFERENCES public.manuals(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  view_count INTEGER NOT NULL DEFAULT 0,
  last_viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_share_tokens_token ON public.share_tokens(token);
CREATE INDEX IF NOT EXISTS idx_share_tokens_manual_id ON public.share_tokens(manual_id);
CREATE INDEX IF NOT EXISTS idx_share_tokens_created_by ON public.share_tokens(created_by);
CREATE INDEX IF NOT EXISTS idx_share_tokens_expires_at ON public.share_tokens(expires_at)
  WHERE revoked_at IS NULL;

-- Keep updated_at fresh on manuals
CREATE OR REPLACE FUNCTION public.set_manuals_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS manuals_set_updated_at ON public.manuals;
CREATE TRIGGER manuals_set_updated_at
  BEFORE UPDATE ON public.manuals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_manuals_updated_at();

-- ═══════════════════════════════════════════════════════════════
-- HELPERS (security definer — used by policies & public share flow)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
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
    SELECT 1 FROM public.manuals
    WHERE id = p_manual_id
      AND user_id = auth.uid()
  );
$$;

/**
 * Valid share token = not revoked AND (no expiry OR not yet expired).
 */
CREATE OR REPLACE FUNCTION public.is_share_token_valid(p_token TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.share_tokens
    WHERE token = p_token
      AND revoked_at IS NULL
      AND (expires_at IS NULL OR expires_at > NOW())
  );
$$;

/**
 * Resolve a share token → manual row for recipients.
 * Returns nothing if token is missing, revoked, or expired.
 * Callable by anon + authenticated (no direct table SELECT required).
 */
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
BEGIN
  IF NOT public.is_share_token_valid(p_token) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT m.id, m.title, m.content, m.created_at, m.updated_at
  FROM public.manuals m
  INNER JOIN public.share_tokens st ON st.manual_id = m.id
  WHERE st.token = p_token
  LIMIT 1;
END;
$$;

/**
 * Atomically increment view_count for a valid token.
 * Returns false if token is invalid.
 */
CREATE OR REPLACE FUNCTION public.record_share_view(p_token TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE public.share_tokens
  SET
    view_count = view_count + 1,
    last_viewed_at = NOW()
  WHERE token = p_token
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > NOW());

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

-- Allow anyone to call the share helpers (no table grants needed)
GRANT EXECUTE ON FUNCTION public.get_manual_by_share_token(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_share_view(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_share_token_valid(TEXT) TO anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- RLS — MANUALS
-- Owners only. Public access goes through get_manual_by_share_token().
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.manuals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manuals FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own manuals" ON public.manuals;
CREATE POLICY "Users can view own manuals"
  ON public.manuals FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own manuals" ON public.manuals;
CREATE POLICY "Users can create own manuals"
  ON public.manuals FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own manuals" ON public.manuals;
CREATE POLICY "Users can update own manuals"
  ON public.manuals FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own manuals" ON public.manuals;
CREATE POLICY "Users can delete own manuals"
  ON public.manuals FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Admins can read all manuals (support / moderation)
DROP POLICY IF EXISTS "Admins can view all manuals" ON public.manuals;
CREATE POLICY "Admins can view all manuals"
  ON public.manuals FOR SELECT TO authenticated
  USING (public.is_admin());

-- ═══════════════════════════════════════════════════════════════
-- RLS — SHARE TOKENS
-- Owners manage their tokens. No public table SELECT (use functions).
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.share_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_tokens FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can view own share tokens" ON public.share_tokens;
CREATE POLICY "Owners can view own share tokens"
  ON public.share_tokens FOR SELECT TO authenticated
  USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Owners can create share tokens" ON public.share_tokens;
CREATE POLICY "Owners can create share tokens"
  ON public.share_tokens FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND public.owns_manual(manual_id)
  );

-- Update = revoke, extend expiry (owners only)
DROP POLICY IF EXISTS "Owners can update own share tokens" ON public.share_tokens;
CREATE POLICY "Owners can update own share tokens"
  ON public.share_tokens FOR UPDATE TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Owners can delete own share tokens" ON public.share_tokens;
CREATE POLICY "Owners can delete own share tokens"
  ON public.share_tokens FOR DELETE TO authenticated
  USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Admins can view all share tokens" ON public.share_tokens;
CREATE POLICY "Admins can view all share tokens"
  ON public.share_tokens FOR SELECT TO authenticated
  USING (public.is_admin());

-- ═══════════════════════════════════════════════════════════════
-- Tighten profiles helper policies to use is_admin()
-- ═══════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.is_admin());

-- ═══════════════════════════════════════════════════════════════
-- Maintenance helpers (run manually or via cron)
-- ═══════════════════════════════════════════════════════════════

-- Example:
-- DELETE FROM public.share_tokens
-- WHERE expires_at IS NOT NULL AND expires_at < NOW();
--
-- DELETE FROM public.share_tokens
-- WHERE revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '90 days';
