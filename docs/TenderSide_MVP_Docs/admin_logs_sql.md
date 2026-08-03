# admin_logs — SQL reference

Run in the Supabase SQL editor if the table is missing (also in migrations `002` + `010`).

```sql
-- ═══════════════════════════════════════════════════════════════
-- admin_logs — audit trail for admin actions
-- ═══════════════════════════════════════════════════════════════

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

DROP POLICY IF EXISTS "admin_logs_insert_admin" ON public.admin_logs;
DROP POLICY IF EXISTS "admin_logs_select_admin" ON public.admin_logs;

CREATE POLICY "admin_logs_insert_admin"
  ON public.admin_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() ->> 'user_role') = 'admin'
    AND admin_id = auth.uid()
  );

CREATE POLICY "admin_logs_select_admin"
  ON public.admin_logs
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

-- No public UPDATE / DELETE

GRANT SELECT, INSERT ON public.admin_logs TO authenticated;
```

App helper: `logAdminAction()` in `lib/db/admin-logs.ts`.
