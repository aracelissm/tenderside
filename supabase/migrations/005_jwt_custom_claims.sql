-- TenderSide: JWT custom claims (user_role) via Custom Access Token Hook
-- Run after 001–004. Then enable the hook in Dashboard:
--   Authentication → Hooks → Custom Access Token → public.custom_access_token_hook

-- ═══════════════════════════════════════════════════════════════
-- 1. Hook: inject profiles.role → claims.user_role
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  claims jsonb;
  user_role text;
BEGIN
  claims := event->'claims';

  -- Source of truth remains public.profiles.role
  SELECT p.role
  INTO user_role
  FROM public.profiles p
  WHERE p.user_id = (event->>'user_id')::uuid;

  claims := jsonb_set(
    claims,
    '{user_role}',
    to_jsonb(COALESCE(user_role, 'user'))
  );

  event := jsonb_set(event, '{claims}', claims);
  RETURN event;
END;
$$;

-- ═══════════════════════════════════════════════════════════════
-- 2. Least-privilege grants (only Auth admin may run the hook)
-- ═══════════════════════════════════════════════════════════════

GRANT USAGE ON SCHEMA public TO supabase_auth_admin;

GRANT EXECUTE
  ON FUNCTION public.custom_access_token_hook(jsonb)
  TO supabase_auth_admin;

REVOKE EXECUTE
  ON FUNCTION public.custom_access_token_hook(jsonb)
  FROM PUBLIC, anon, authenticated;

-- Auth admin must be able to read profiles during token issuance
GRANT SELECT ON TABLE public.profiles TO supabase_auth_admin;

-- RLS would still apply unless we allow auth admin to read roles
DROP POLICY IF EXISTS "Auth admin can read profiles for JWT hook" ON public.profiles;
CREATE POLICY "Auth admin can read profiles for JWT hook"
  ON public.profiles
  FOR SELECT
  TO supabase_auth_admin
  USING (true);

-- ═══════════════════════════════════════════════════════════════
-- 3. Fast-path helpers using JWT claim
-- ═══════════════════════════════════════════════════════════════

/**
 * Prefer JWT claim (no table hit). Falls back to profiles if claim missing
 * (e.g. sessions issued before the hook was enabled).
 */
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (auth.jwt() ->> 'user_role') = 'admin',
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid()
        AND role = 'admin'
    ),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 4. Admin RLS policies — JWT-first (same is_admin() under the hood)
--    Re-create waitlist / admin_logs / profiles policies cleanly
-- ═══════════════════════════════════════════════════════════════

-- Profiles: admins can view all
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    (auth.jwt() ->> 'user_role') = 'admin'
    OR auth.uid() = user_id
  );

-- Waitlist
DROP POLICY IF EXISTS "Admins can view waitlist" ON public.waitlist;
CREATE POLICY "Admins can view waitlist"
  ON public.waitlist FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

DROP POLICY IF EXISTS "Admins can delete from waitlist" ON public.waitlist;
CREATE POLICY "Admins can delete from waitlist"
  ON public.waitlist FOR DELETE TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- Admin logs
DROP POLICY IF EXISTS "Admins can insert logs" ON public.admin_logs;
CREATE POLICY "Admins can insert logs"
  ON public.admin_logs FOR INSERT TO authenticated
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin');

DROP POLICY IF EXISTS "Admins can view logs" ON public.admin_logs;
CREATE POLICY "Admins can view logs"
  ON public.admin_logs FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- Manuals (admin read-all)
DROP POLICY IF EXISTS "Admins can view all manuals" ON public.manuals;
CREATE POLICY "Admins can view all manuals"
  ON public.manuals FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR (auth.jwt() ->> 'user_role') = 'admin'
  );

-- Share tokens (admin read-all)
DROP POLICY IF EXISTS "Admins can view all share tokens" ON public.share_tokens;
CREATE POLICY "Admins can view all share tokens"
  ON public.share_tokens FOR SELECT TO authenticated
  USING (
    auth.uid() = created_by
    OR (auth.jwt() ->> 'user_role') = 'admin'
  );

-- ═══════════════════════════════════════════════════════════════
-- 5. Notes
-- ═══════════════════════════════════════════════════════════════
-- After deploying:
-- 1. Dashboard → Authentication → Hooks → enable Custom Access Token
--    function: public.custom_access_token_hook
-- 2. Existing sessions need a refresh (or re-login) to receive user_role
-- 3. Promote admin still via:
--      UPDATE public.profiles SET role = 'admin' WHERE email = '...';
--    Then have that user refreshSession() / sign in again
