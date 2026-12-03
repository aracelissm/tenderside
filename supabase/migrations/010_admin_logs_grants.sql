-- Ensure admin_logs is ready for app-level logAdminAction() + activity feed.
-- Safe to re-run. Table may already exist from 002.

CREATE TABLE IF NOT EXISTS public.admin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES auth.users(id),
  action TEXT NOT NULL,
  target TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_logs_created_at
  ON public.admin_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_logs_admin_id
  ON public.admin_logs (admin_id);

ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_logs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can insert logs" ON public.admin_logs;
DROP POLICY IF EXISTS "Admins can view logs" ON public.admin_logs;
DROP POLICY IF EXISTS "admin_logs_insert_admin" ON public.admin_logs;
DROP POLICY IF EXISTS "admin_logs_select_admin" ON public.admin_logs;

-- Insert only as the acting admin (JWT claim + matching admin_id)
CREATE POLICY "admin_logs_insert_admin"
  ON public.admin_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() ->> 'user_role') = 'admin'
    AND admin_id = auth.uid()
  );

-- All admins can read the audit trail
CREATE POLICY "admin_logs_select_admin"
  ON public.admin_logs
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- No UPDATE / DELETE for clients (service role only if ever needed)

GRANT SELECT, INSERT ON public.admin_logs TO authenticated;
