# TenderSide MVP – Implementation Checklist

Use this checklist to track progress on the core MVP.

---

## 1. Foundation

- [ ] Next.js project running on Vercel
- [ ] Supabase project created
- [ ] Environment variables configured (`.env.local`)
- [ ] Drizzle ORM set up and connected
- [ ] Official logos uploaded to `/public/logos/`

---

## 2. Authentication

- [ ] Supabase Magic Link auth working
- [ ] `lib/supabase/server.ts` and `client.ts` helpers created
- [ ] Auth callback route working
- [ ] Protected routes redirect unauthenticated users

---

## 3. Waitlist

- [ ] `waitlist` table created
- [ ] RLS policies applied (public insert, admin read/delete)
- [ ] Resend account created + domain verified
- [ ] `lib/email/waitlist.ts` implemented (branded email)
- [ ] `app/actions/waitlist.ts` Server Action working
- [ ] `components/WaitlistForm.tsx` with loading/success/error states
- [ ] Confirmation email arrives correctly

---

## 4. Admin Tools

- [ ] `profiles.role` column exists
- [ ] `isAdmin()` helper created
- [ ] Admin waitlist page (`/admin/waitlist`) protected by role
- [ ] Pagination working
- [ ] Search/filter working
- [ ] Delete functionality with confirmation
- [ ] Audit logging (`admin_logs` table + `logAdminAction`)
- [ ] Recent activity section on admin page

---

## 5. Human Manual Creation

- [ ] `manuals` table created + RLS
- [ ] 9-question guided flow page (`/create`)
- [ ] Progress bar + gold focus states
- [ ] Answers collected and saved
- [ ] Grok generation function (`lib/ai/generate-manual.ts`)
- [ ] Manual saved after generation
- [ ] Review page (`/manual/[id]`) working

---

## 6. Private Share Links

- [ ] `share_tokens` table created (with `expires_at`, `revoked_at`, `view_count`, `last_viewed_at`)
- [ ] RLS policies for share_tokens + public manual access
- [ ] `createShareLink()` Server Action
- [ ] `getManualByShareToken()` validation helper
- [ ] `trackShareView()` helper
- [ ] `revokeShareLink()` Server Action
- [ ] `/share/[token]` recipient page (Invitation screen)
- [ ] Share Link Analytics dashboard (`/dashboard/share-links`)

---

## 7. Polish & Security

- [ ] All official logos used correctly (no generic versions)
- [ ] Dark + gold design consistent across all pages
- [ ] Error states and empty states designed
- [ ] Mobile responsiveness checked
- [ ] Service role key never exposed to client
- [ ] Basic rate limiting considered for public forms

---

## 8. Documentation (Already Done)

- [x] Grok CLI Prompts
- [x] Code Implementations
- [x] Database Schema & RLS
- [x] Email Setup (Resend)
- [x] Share Links System
- [x] Architecture Overview
- [x] This Checklist

---

## Priority Order (Suggested)

1. Waitlist + Resend (get emails flowing)
2. Auth + basic protected routes
3. Create Manual flow + Grok generation
4. Share links (create + validate + revoke)
5. Admin waitlist tools
6. Share analytics dashboard
7. Polish + edge cases

---

*Last updated: July 30, 2026*