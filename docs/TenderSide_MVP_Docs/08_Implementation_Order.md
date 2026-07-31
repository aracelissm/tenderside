# Implementation Order & Verification

Follow this sequence on a clean Supabase project.

---

## Phase A — Supabase project

1. Create project at supabase.com  
2. Copy **Project URL** + **anon key** + **service_role key** + **JWT Secret**  
3. Local `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
SUPABASE_JWT_SECRET=your-jwt-secret
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

4. Auth → URL Configuration  
   - Site URL: `http://localhost:3000`  
   - Redirect: `http://localhost:3000/auth/callback`  
5. Auth → Providers → Email enabled (magic link / OTP)

---

## Phase B — SQL migrations (SQL Editor)

Run **in order**:

| # | File | What it does |
|---|------|----------------|
| 1 | `001_profiles_and_roles.sql` | profiles, signup trigger, base RLS |
| 2 | `002_waitlist_and_admin_logs.sql` | waitlist + admin_logs |
| 3 | `003_manuals_share_tokens_rls.sql` | manuals, share_tokens, share RPCs |
| 4 | `004_secure_rpc_functions.sql` | token validation, owner share RPCs |
| 5 | `005_jwt_custom_claims.sql` | `custom_access_token_hook`, JWT admin RLS |
| 6 | `007_complete_rls_policies.sql` | **authoritative** full policy matrix |
| 7 | `008_rls_with_functions.sql` | INVOKER owner/admin RPCs |
| 8 | `009_secure_function_patterns.sql` | hardening (search_path, asserts, grants) |

Optional: `006_verify_jwt_claims.sql` (diagnostics only)

**Enable hook:** Authentication → Hooks → Custom Access Token → `public.custom_access_token_hook`

**Promote yourself:**

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
```

Sign out / refresh session so JWT gets `user_role: "admin"`.

---

## Phase C — App install

```bash
cd tenderside
npm install
npm run dev
```

Deps required: `@supabase/ssr`, `@supabase/supabase-js`, `jose`

---

## Phase D — Verify (sanity checklist)

### Auth

- [ ] `/login` sends magic link  
- [ ] Link lands on `/auth/callback` → `/create`  
- [ ] Unauthenticated `/create` redirects to `/login`  
- [ ] `GET /api/me` returns `userId` + claims when signed in  
- [ ] Signed-out `GET /api/me` → 401  

### Roles / JWT

- [ ] `profiles.role = admin` for your user  
- [ ] After refresh, `/admin/verify-claims` shows **Propagated · Match**  
- [ ] JWT payload contains `"user_role": "admin"`  
- [ ] Non-admin visiting `/admin` redirects to `/create`  
- [ ] `GET /api/admin/health` → 200 for admin, 403 for user  

### RLS

```sql
SELECT relname, relrowsecurity, relforcerowsecurity
FROM pg_class
WHERE relname IN ('profiles','waitlist','admin_logs','manuals','share_tokens');
-- all true / true

SELECT tablename, policyname, cmd
FROM pg_policies WHERE schemaname = 'public'
ORDER BY 1, 2;
```

### Share

- [ ] Owner creates token via `create_share_token` RPC  
- [ ] `/share/[token]/view` shows manual for valid token  
- [ ] Expired / revoked token → not found  
- [ ] `POST /api/share/[token]/view` increments `view_count`  

### Waitlist admin

- [ ] `/admin/waitlist` lists rows  
- [ ] Remove entry works (optimistic UI + audit log attempt)  

---

## Phase E — Production

1. Add production Site URL + redirect in Supabase Auth  
2. Set Vercel env vars (same keys; `NEXT_PUBLIC_SITE_URL=https://…`)  
3. Re-run migration list if production DB is empty  
4. Promote production admin email  
5. Verify `/api/me` and `/admin/verify-claims` on prod  

---

## Common failures

| Symptom | Fix |
|---------|-----|
| No `user_role` in JWT | Hook not enabled, or session not refreshed |
| Admin page redirects away | `profiles.role` still `user`, or stale JWT |
| Share always 404 | Token shape invalid, or RPC grants missing |
| RLS blocks owner | Policies from 007 not applied; check `FORCE RLS` |
| `getUser` fails locally | Missing `NEXT_PUBLIC_SUPABASE_*` env |
