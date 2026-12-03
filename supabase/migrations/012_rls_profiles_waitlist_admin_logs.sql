-- ═══════════════════════════════════════════════════════════════
-- TenderSide — RLS for profiles, waitlist, admin_logs
-- Production-ready. Safe to re-run.
--
-- Admin identity: JWT custom claim user_role = 'admin'
-- (set via custom_access_token_hook from profiles.role)
-- Service role always bypasses RLS.
-- ═══════════════════════════════════════════════════════════════

-- ── Optional helper (JWT claim + profiles fallback) ───────────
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
      SELECT 1
      FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role = 'admin'
    ),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 1. PROFILES
-- Users: SELECT + UPDATE own row only (no self-escalation of role)
-- Admins: SELECT all (for admin tooling)
-- Insert: own row as role='user' (auth trigger is preferred)
-- No client DELETE
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Auth admin can read profiles for JWT hook" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_auth_admin" ON public.profiles;

-- Own profile: read
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Own profile: update (cannot change role)
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND role = (
      SELECT p.role
      FROM public.profiles p
      WHERE p.user_id = auth.uid()
    )
  );

-- Own profile: insert as 'user' only (trigger handle_new_user is preferred)
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND role = 'user'
  );

-- Admins: read all profiles
CREATE POLICY "profiles_select_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Auth hook / JWT custom claims may need to read profiles as supabase_auth_admin
CREATE POLICY "profiles_select_auth_admin"
  ON public.profiles
  FOR SELECT
  TO supabase_auth_admin
  USING (true);

-- Grants (RLS still applies)
GRANT SELECT, UPDATE, INSERT ON public.profiles TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 2. WAITLIST
-- Public: INSERT only
-- Admins: SELECT + DELETE
-- No public read, no client UPDATE
-- Service role: full access (bypasses RLS)
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert into waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "Admins can view waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "Admins can delete from waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_insert_public" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_select_admin" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_delete_admin" ON public.waitlist;

-- Public join form (anon + authenticated)
CREATE POLICY "waitlist_insert_public"
  ON public.waitlist
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    email IS NOT NULL
    AND length(trim(email)) > 0
    AND length(email) <= 254
  );

-- Admins only: list
CREATE POLICY "waitlist_select_admin"
  ON public.waitlist
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Admins only: remove
CREATE POLICY "waitlist_delete_admin"
  ON public.waitlist
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

GRANT INSERT ON public.waitlist TO anon, authenticated;
GRANT SELECT, DELETE ON public.waitlist TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 3. ADMIN_LOGS
-- Admins only: INSERT (as self) + SELECT
-- No UPDATE / DELETE via client
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_logs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can insert logs" ON public.admin_logs;
DROP POLICY IF EXISTS "Admins can view logs" ON public.admin_logs;
DROP POLICY IF EXISTS "admin_logs_insert_admin" ON public.admin_logs;
DROP POLICY IF EXISTS "admin_logs_select_admin" ON public.admin_logs;

-- Admins insert only their own admin_id
CREATE POLICY "admin_logs_insert_admin"
  ON public.admin_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    AND admin_id = auth.uid()
  );

-- Admins can read the full audit trail
CREATE POLICY "admin_logs_select_admin"
  ON public.admin_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

GRANT SELECT, INSERT ON public.admin_logs TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- Access matrix (client keys)
--
-- Table        | anon          | authenticated (user) | admin
-- -------------|---------------|----------------------|------------------
-- profiles     | —             | own R/U; insert user | R all + own U
-- waitlist     | INSERT        | INSERT               | R + D
-- admin_logs   | —             | —                    | I (self) + R
--
-- Service role: full access on all tables (RLS bypass).
-- ═══════════════════════════════════════════════════════════════
