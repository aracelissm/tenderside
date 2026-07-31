-- TenderSide: COMPLETE Row Level Security policies (source of truth)
-- Safe to re-run. Assumes tables from 001–003 exist.
-- Admin checks use JWT claim first: (auth.jwt() ->> 'user_role') = 'admin'

-- ═══════════════════════════════════════════════════════════════
-- Helpers
-- ═══════════════════════════════════════════════════════════════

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
      WHERE user_id = auth.uid() AND role = 'admin'
    ),
    false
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
    WHERE id = p_manual_id AND user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.owns_manual(UUID) FROM PUBLIC, anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- PROFILES
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Auth admin can read profiles for JWT hook" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

-- Own row
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    -- Prevent self-escalation: role must stay the same
    AND role = (SELECT p.role FROM public.profiles p WHERE p.user_id = auth.uid())
  );

-- Optional: allow authenticated insert of own profile (trigger is preferred)
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND role = 'user'
  );

-- Admin read-all
CREATE POLICY "profiles_select_admin"
  ON public.profiles FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- Hook needs SELECT as supabase_auth_admin
CREATE POLICY "profiles_select_auth_admin"
  ON public.profiles FOR SELECT TO supabase_auth_admin
  USING (true);

-- No DELETE for anyone via client (service role only if needed)

-- ═══════════════════════════════════════════════════════════════
-- WAITLIST
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert into waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "Admins can view waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "Admins can delete from waitlist" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_insert_public" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_select_admin" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_delete_admin" ON public.waitlist;

CREATE POLICY "waitlist_insert_public"
  ON public.waitlist FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "waitlist_select_admin"
  ON public.waitlist FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

CREATE POLICY "waitlist_delete_admin"
  ON public.waitlist FOR DELETE TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- No public SELECT / UPDATE

-- ═══════════════════════════════════════════════════════════════
-- ADMIN LOGS
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_logs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can insert logs" ON public.admin_logs;
DROP POLICY IF EXISTS "Admins can view logs" ON public.admin_logs;
DROP POLICY IF EXISTS "admin_logs_insert_admin" ON public.admin_logs;
DROP POLICY IF EXISTS "admin_logs_select_admin" ON public.admin_logs;

CREATE POLICY "admin_logs_insert_admin"
  ON public.admin_logs FOR INSERT TO authenticated
  WITH CHECK (
    (auth.jwt() ->> 'user_role') = 'admin'
    AND admin_id = auth.uid()
  );

CREATE POLICY "admin_logs_select_admin"
  ON public.admin_logs FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- No UPDATE / DELETE via client

-- ═══════════════════════════════════════════════════════════════
-- MANUALS
-- Owner CRUD. Public access only via get_manual_by_share_token RPC.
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

CREATE POLICY "manuals_select_own"
  ON public.manuals FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "manuals_insert_own"
  ON public.manuals FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "manuals_update_own"
  ON public.manuals FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "manuals_delete_own"
  ON public.manuals FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "manuals_select_admin"
  ON public.manuals FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- ═══════════════════════════════════════════════════════════════
-- SHARE TOKENS
-- Owners manage tokens for manuals they own.
-- Public never SELECTs this table — use RPCs.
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

CREATE POLICY "share_tokens_select_own"
  ON public.share_tokens FOR SELECT TO authenticated
  USING (auth.uid() = created_by);

CREATE POLICY "share_tokens_insert_own"
  ON public.share_tokens FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND public.owns_manual(manual_id)
  );

CREATE POLICY "share_tokens_update_own"
  ON public.share_tokens FOR UPDATE TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "share_tokens_delete_own"
  ON public.share_tokens FOR DELETE TO authenticated
  USING (auth.uid() = created_by);

CREATE POLICY "share_tokens_select_admin"
  ON public.share_tokens FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- ═══════════════════════════════════════════════════════════════
-- POLICY MATRIX (reference)
-- ═══════════════════════════════════════════════════════════════
-- Table          | anon              | authenticated           | admin (JWT)
-- ---------------|-------------------|-------------------------|------------
-- profiles       | —                 | own R/U; insert role=user| R all
-- waitlist       | INSERT            | INSERT                  | R / D
-- admin_logs     | —                 | —                      | I (own id) / R
-- manuals        | — (use RPC)       | own CRUD               | R all
-- share_tokens   | — (use RPC)       | own CRUD (must own manual)| R all
--
-- Public share: get_manual_by_share_token() + record_share_view()
-- (SECURITY DEFINER, grants locked in 004)
