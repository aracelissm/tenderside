# TenderSide MVP Documentation

Technical reference for the live implementation in this repo.

**Last sanity-checked:** July 31, 2026

---

## Files

| File | Description |
|------|-------------|
| `00_README.md` | This index |
| `01_Grok_CLI_Prompts.md` | Ready-to-use prompts for next work |
| `02_Code_Implementations.md` | Key code paths (auth, share, admin) |
| `03_Database_Schema_and_RLS.md` | Tables, migrations, RLS matrix |
| `04_Email_Setup_Resend.md` | Resend setup (waitlist email) |
| `05_Share_Links_System.md` | Tokens, RPCs, view tracking |
| `06_Architecture_Overview.md` | Routes, security model, flows |
| `07_MVP_Checklist.md` | Ordered checklist (current status) |
| `08_Implementation_Order.md` | Exact apply order + verify steps |
| `../SECURE_RLS_FUNCTION_PATTERNS.md` | INVOKER vs DEFINER rules |

---

## Current stack (as implemented)

| Layer | Choice |
|-------|--------|
| App | Next.js App Router (repo on Vercel) |
| Auth | Supabase magic link (`signInWithOtp`) |
| Roles | `profiles.role` + JWT claim `user_role` |
| DB | Supabase Postgres + RLS |
| Functions | Postgres RPCs (INVOKER owner/admin, DEFINER share) |
| Email | Resend (waitlist confirmation) |
| JWT verify | `getUser()` + optional `jose` (HS256 / JWKS) |

---

## Migration order (must run in sequence)

```
001_profiles_and_roles.sql
002_waitlist_and_admin_logs.sql
003_manuals_share_tokens_rls.sql
004_secure_rpc_functions.sql
005_jwt_custom_claims.sql
006_verify_jwt_claims.sql          (optional diagnostics)
007_complete_rls_policies.sql      (authoritative RLS)
008_rls_with_functions.sql
009_secure_function_patterns.sql   (hardening pass)
```

Then in Dashboard: **Authentication → Hooks → Custom Access Token**
→ enable `public.custom_access_token_hook`

---

## Brand constants

- Background: `#0B0B0D`
- Gold: `#D4AF37`
- Champagne: `#F2EAD7`
- Official logos only (see `/public/brand/`)

---

## Quick health checks

| Check | How |
|-------|-----|
| Magic link | `/login` → email → land on `/create` |
| JWT claim | `/admin/verify-claims` (admin) |
| Session API | `GET /api/me` |
| Admin API | `GET /api/admin/health` |
| Share view | `POST /api/share/[token]/view` |
