# TenderSide MVP – Architecture Overview

High-level technical architecture for the TenderSide MVP.

---

## 1. Core Stack

| Layer              | Technology                          | Purpose                                      |
|--------------------|-------------------------------------|----------------------------------------------|
| Frontend           | Next.js 15 (App Router)             | UI, Server Components, Server Actions        |
| Hosting            | Vercel                              | Deployment, Edge, Preview environments       |
| Auth               | Supabase Auth (Magic Links)         | Passwordless authentication                  |
| Database           | Supabase Postgres + Drizzle ORM     | Data storage + type-safe queries             |
| Email              | Resend                              | Transactional emails (waitlist + product)    |
| AI                 | Vercel AI SDK + `@ai-sdk/xai`       | Human Manual generation (Grok)               |
| Share Tokens       | nanoid                              | Unguessable private links                    |

---

## 2. Main User Flows

### A. Waitlist Flow
1. User submits email (+ optional name) on the public waitlist page
2. Server Action validates → saves to `waitlist` table
3. Resend sends branded confirmation email
4. Success state shown on the page

### B. Create Human Manual Flow
1. User authenticates via Magic Link
2. Guided 9-question progressive form
3. Answers stored → sent to Grok via AI SDK
4. Generated Manual saved in `manuals` table
5. User reviews and can edit sections

### C. Private Share Flow
1. Owner creates a share link (optional expiration)
2. System generates `nanoid(32)` token → saves in `share_tokens`
3. Owner copies private URL (`/share/[token]`)
4. Recipient opens link → system validates token (not expired + not revoked)
5. View is tracked → Invitation screen → Manual experience begins

---

## 3. Data Model (Simplified)

```
auth.users
    └── profiles (role: user | admin)
            └── manuals
                    └── share_tokens (expires_at, revoked_at, view_count)

waitlist (public submissions)
admin_logs (audit trail for admin actions)
```

---

## 4. Security Model

- **Authentication**: Supabase Magic Links
- **Authorization**: Role-based (`profiles.role = 'admin'`)
- **Data Access**: Strict Row Level Security (RLS)
- **Share Links**: Server-side validation + RLS (token must be valid, non-expired, non-revoked)
- **Email**: Resend with verified domain
- **Secrets**: Never expose `SUPABASE_SERVICE_ROLE_KEY` or `RESEND_API_KEY` to the client

---

## 5. Key Routes

| Route                        | Purpose                              | Access          |
|-----------------------------|--------------------------------------|-----------------|
| `/` or waitlist page        | Public waitlist                      | Public          |
| `/login`                    | Magic link login                     | Public          |
| `/create`                   | Guided question flow                 | Authenticated   |
| `/manual/[id]`              | Review / edit own Manual             | Owner           |
| `/share/[token]`            | Recipient experience                 | Public (token)  |
| `/dashboard`                | Owner overview                       | Authenticated   |
| `/dashboard/share-links`    | Share link analytics + revoke        | Owner           |
| `/admin/waitlist`           | Waitlist management                  | Admin only      |

---

## 6. Brand & UI Constants

- Background: `#0B0B0D`
- Gold: `#D4AF37`
- Champagne text: `#F2EAD7`
- Soft gray: `#A8A8A8`

Official logos only (never generic infinity-heart approximations).

---

## 7. Future Expansion Points

- Full 15-phase recipient Sharing Experience
- Structured Manual sections (instead of single text blob)
- Relationship lenses (Partner, Friend, Family, etc.)
- AI Companion chat grounded in the Manual
- Living Manual updates + notifications

---

*Last updated: July 30, 2026*