# Architecture Overview

---

## High-level

```
Browser
  ├─ Marketing pages (public)
  ├─ /login → magic link
  ├─ /create /manual (auth required)
  ├─ /admin/* (auth + role admin)
  └─ /share/[token]/view (public, RPC)

Next.js (Vercel)
  ├─ middleware.ts          session refresh + route gates
  ├─ Server Actions         auth, admin, manuals
  ├─ Route Handlers         /api/me, /api/admin/*, /api/share/*
  └─ lib/auth + lib/db      verified JWT + RPC wrappers

Supabase
  ├─ Auth                   magic link, JWT + user_role claim
  ├─ Postgres + RLS         profiles, waitlist, manuals, share_tokens
  └─ RPCs                   INVOKER (owner/admin) / DEFINER (share)
```

---

## Auth flow

```
1. POST email via sendMagicLink
2. Supabase emails magic link
3. User clicks → /auth/callback?code=
4. exchangeCodeForSession
5. ensureProfile(user)
6. Redirect /create (or ?next=)
7. On each token issue → custom_access_token_hook
   adds user_role from profiles.role
```

---

## Security layers

| Layer | Mechanism |
|-------|-----------|
| Edge / middleware | Cookie session refresh; redirect if no user on protected paths |
| JWT verification | `getUser()` (authoritative); optional `jose` for Bearer |
| App gates | `requireAdmin`, `withVerifiedUser`, `withVerifiedAdmin` |
| RLS | FORCE on all core tables; JWT-first admin policies |
| RPCs | INVOKER for user data; DEFINER only for share resolve |
| Share tokens | Shape validation, expiry, revoke, no public table SELECT |

---

## Key routes

| Path | Access |
|------|--------|
| `/` `/about` `/pricing` | Public |
| `/login` | Public (redirect if signed in) |
| `/auth/callback` | Public (code exchange) |
| `/create` `/manual` | Authenticated |
| `/admin` `/admin/waitlist` `/admin/verify-claims` | Admin |
| `/share/[token]/view` | Public (valid token) |
| `/api/me` | Verified user |
| `/api/admin/health` | Verified admin |
| `/api/share/[token]/view` | Public POST |

---

## Env vars

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY      # server only
SUPABASE_JWT_SECRET            # local JWT verify
NEXT_PUBLIC_SITE_URL
RESEND_API_KEY                 # waitlist email
```

---

## Repo map (auth & data)

```
lib/supabase/     client, server, middleware, admin
lib/auth/         profile, jwt, verify-jwt, api-guard, types
lib/db/           manuals, share, share-tokens, admin-waitlist
app/actions/      auth.ts, admin.ts
app/admin/        layout gate, waitlist, verify-claims
middleware.ts     protected prefixes
supabase/migrations/  001–009
supabase/functions/   optional edge share helpers
```
