# TenderSide MVP – Implementation Checklist

Status after July 31, 2026 sanity check.
`[x]` = present in repo · `[ ]` = still to wire / configure in your project

---

## 1. Foundation

- [x] Next.js App Router project structure
- [ ] Supabase project created (your account)
- [x] `.env.example` with required keys
- [ ] `.env.local` filled with real secrets
- [x] Official brand assets under `/public/brand/`
- [x] Tailwind + design tokens (dark + gold)

---

## 2. Authentication

- [x] `lib/supabase/client.ts` + `server.ts` + middleware helper
- [x] Root `middleware.ts` protects `/create`, `/manual`, `/admin`
- [x] Magic link Server Action `sendMagicLink`
- [x] `/login` UI wired to action
- [x] `/auth/callback` exchanges code + `ensureProfile`
- [x] `signOut` + `SignOutButton`
- [x] JWT verification module (`verify-jwt.ts` + `jose`)
- [x] `GET /api/me` (verified session)
- [ ] Hook enabled in Supabase Dashboard
- [ ] End-to-end magic link tested with real email

---

## 3. Profiles & RBAC

- [x] `profiles` table + signup trigger (`001`)
- [x] Role check helpers (`isAdmin`, `requireAdmin`)
- [x] JWT claim `user_role` via `custom_access_token_hook` (`005`)
- [x] Admin layout role gate
- [x] `/admin/verify-claims` diagnostic
- [x] `GET /api/admin/health`
- [ ] First admin promoted in SQL
- [ ] Claim match confirmed on verify page

---

## 4. Waitlist

- [x] `waitlist` + `admin_logs` tables + RLS
- [x] Admin waitlist page + optimistic delete
- [x] INVOKER RPCs `admin_list_waitlist` / `admin_delete_waitlist_entry`
- [ ] Resend domain verified + confirmation email live
- [ ] Public waitlist form writing to table on production

---

## 5. Manuals & generation

- [x] `manuals` table + owner RLS
- [x] INVOKER RPCs: list / get / upsert / update section
- [x] UI shells: `/create`, `/create/generating`, `/manual`, `/manual/edit`
- [ ] Grok/`@ai-sdk/xai` generation wired to persist via `upsert_my_manual`
- [ ] Section editor calling `update_my_manual_section`

---

## 6. Share links

- [x] `share_tokens` table + owner RLS
- [x] DEFINER RPCs: create / revoke / extend / get by token / record view
- [x] Token shape validation
- [x] `/share/[token]/view` + not-found
- [x] `POST /api/share/[token]/view`
- [x] Optional Edge Functions under `supabase/functions/`
- [ ] Owner share dashboard fully wired to RPCs (UI partial)

---

## 7. Security

- [x] RLS enabled + **FORCE** on all core tables (`007`)
- [x] Secure function patterns (`009`)
- [x] No public SELECT on manuals/tokens
- [x] Admin JWT-first policies
- [x] Docs: `SECURE_RLS_FUNCTION_PATTERNS.md`
- [ ] Production service role never exposed to client
- [ ] Penetration pass: token guessing, role escalation, IDOR

---

## 8. Docs (this folder)

- [x] README + architecture + checklist updated
- [x] Implementation order (`08_`)
- [x] Schema/RLS matrix matches migrations
- [x] Grok CLI prompts refreshed

---

## Suggested next coding tasks

1. Wire create-flow answers → `upsert_my_manual` after Grok generation
2. Wire `/manual/share` UI to `create_share_token` / revoke / extend
3. Finish Resend waitlist confirmation on the public form
4. Add rate limit on `record_share_view` at the edge
