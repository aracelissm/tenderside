# Grok CLI / Agent Prompts

Copy-paste prompts for the next implementation slices.
Assumes migrations **001–009** and auth stack already in the repo.

---

## 1. Wire manual generation → DB

```
Wire the create flow so questionnaire answers call upsert_my_manual after Grok generation.

- Use lib/db/manuals.ts upsertMyManual
- Store answers JSON and generated content sections
- On success redirect to /manual
- Keep TenderSide dark+gold UI
- Use the existing SYSTEM_PROMPT / streamHumanManual if present
- Server Action only; no service role on the client
```

---

## 2. Section-level editor → RPC

```
Connect /manual/edit to update_my_manual_section RPC via lib/db/manuals.ts.

- Optimistic UI with rollback on error
- One save per section
- Validate section keys match MANUAL_SECTIONS ids
- require authenticated user (middleware already protects /manual)
```

---

## 3. Share dashboard UI

```
Implement /manual/share fully against share RPCs:

- list_my_share_tokens
- createShareToken / revokeShareToken / extendShareToken from lib/db/share-tokens.ts
- Copy link, optional QR, show view_count + expires_at
- Optimistic create/revoke
- Brand styling consistent with AppHeader
```

---

## 4. Waitlist + Resend

```
Finish public waitlist form → insert into waitlist (RLS public INSERT) then sendWaitlistConfirmation via Resend.

- Server Action with zod email validation
- Use official logo in HTML email
- Do not expose service role
- Return friendly success/error to UI
```

---

## 5. Rate-limit share views

```
Add simple rate limiting to POST /api/share/[token]/view

- Per-IP + per-token sliding window (in-memory or Upstash if available)
- Still call record_share_view only when allowed
- Return 429 when limited
```

---

## 6. Audit log admin page

```
Build /admin/audit reading admin_logs with admin RLS.

- requireAdmin / JWT user_role
- Table: time, action, target, admin email if joinable
- Pagination
```

---

## Sanity prompts

```
Review lib/auth/verify-jwt.ts and middleware.ts for gaps in JWT verification and protected routes. Propose minimal patches only.
```

```
Diff docs/TenderSide_MVP_Docs/03_Database_Schema_and_RLS.md against supabase/migrations/007 and 009. List any mismatches.
```

```
Produce a production launch checklist for TenderSide auth + RLS + share links only.
```
