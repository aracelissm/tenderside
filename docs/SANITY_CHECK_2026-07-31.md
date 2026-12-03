# Sanity Check — July 31, 2026

## What was reviewed

Auth (magic link), profiles/RBAC, JWT custom claims, JWT verification, RLS policies, INVOKER/DEFINER functions, share tokens, admin waitlist, API guards, and docs.

## Repo status

### Solid (in code)

- Supabase clients + middleware route protection  
- Magic link action + callback + profile ensure  
- Migrations **001–009** covering schema, RLS, RPCs, JWT hook, hardening  
- `verify-jwt.ts` (getUser + jose HS256/JWKS)  
- `/api/me`, `/api/admin/health`  
- Admin layout gate + waitlist delete via INVOKER RPC  
- Share resolve via DEFINER RPC + view tracking API  
- Secure function pattern doc  

### Requires your Supabase project

- Run migrations 001→009 in order  
- Enable **Custom Access Token** hook  
- Set `.env.local` (URL, anon, service role, JWT secret, site URL)  
- Promote admin email + refresh session  
- Real magic-link email delivery test  

### Still product work (not just infra)

- Persist Grok generation into `manuals` via `upsert_my_manual`  
- Full share dashboard UI on `/manual/share`  
- Resend confirmation on public waitlist form  
- Rate limit on share view endpoint  

## Doc updates in this pass

| File | Change |
|------|--------|
| `00_README.md` | Current stack + migration list |
| `01_Grok_CLI_Prompts.md` | Next-slice prompts only |
| `02_Code_Implementations.md` | Points at live files |
| `03_Database_Schema_and_RLS.md` | Matches 007/009 |
| `05_Share_Links_System.md` | RPC + routes as built |
| `06_Architecture_Overview.md` | Security layers + route map |
| `07_MVP_Checklist.md` | Checked boxes vs gaps |
| `08_Implementation_Order.md` | **New** apply + verify sequence |
| `SANITY_CHECK_2026-07-31.md` | This summary |

## Recommended next hour

1. Apply SQL 001–009 + enable hook  
2. `npm install && npm run dev`  
3. Magic link → `/admin/verify-claims` → expect **Propagated · Match**  
4. Hit `/api/me` and `/api/admin/health`  
5. Start prompt **#1** (generation → `upsert_my_manual`)  
