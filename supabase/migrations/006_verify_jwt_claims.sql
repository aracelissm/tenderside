-- Optional diagnostics (run in SQL Editor while testing)
-- These do not change schema — helpers for manual verification only.

-- 1) Confirm the hook function exists and is owned correctly
SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS args,
  r.rolname AS owner
FROM pg_proc p
JOIN pg_roles r ON r.oid = p.proowner
WHERE p.proname = 'custom_access_token_hook';

-- 2) Confirm supabase_auth_admin can execute it
SELECT has_function_privilege(
  'supabase_auth_admin',
  'public.custom_access_token_hook(jsonb)',
  'execute'
) AS auth_admin_can_execute;

-- 3) Simulate claim injection for a known user (replace email)
-- Returns the role that would be written into the JWT
SELECT p.user_id, p.email, p.role AS would_become_user_role
FROM public.profiles p
WHERE p.email = 'you@example.com';

-- 4) After signing in, decode is done in the app at /admin/verify-claims
-- In SQL you can only inspect profiles; JWT contents are client/session-side.
