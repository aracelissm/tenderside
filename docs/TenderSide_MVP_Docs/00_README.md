# TenderSide MVP Documentation

This folder contains the complete technical documentation for the TenderSide MVP implementation, generated and refined during the build process.

---

## Files Overview

| File | Description |
|------|-------------|
| `00_README.md` | This index |
| `01_Grok_CLI_Prompts.md` | All ready-to-use `xai` / Grok CLI prompts |
| `02_Code_Implementations.md` | Production-ready code snippets (email, actions, components, helpers) |
| `03_Database_Schema_and_RLS.md` | Tables, indexes, and full Row Level Security policies |
| `04_Email_Setup_Resend.md` | Resend account setup, branding, costs, and email strategy |
| `05_Share_Links_System.md` | Private share links: creation, expiration, revocation, analytics |
| `06_Architecture_Overview.md` | High-level architecture, flows, routes, and security model |
| `07_MVP_Checklist.md` | Practical implementation checklist with priority order |

---

## Quick Start Order

1. Set up Resend (`04_Email_Setup_Resend.md`)
2. Create database tables + RLS (`03_Database_Schema_and_RLS.md`)
3. Implement waitlist flow (`02_Code_Implementations.md` + prompts in `01_`)
4. Add share link system (`05_Share_Links_System.md`)
5. Build admin tools using the prompts in `01_Grok_CLI_Prompts.md`
6. Review architecture + track progress (`06_` and `07_`)

---

## Brand & Design Constants

- Background: `#0B0B0D`
- Gold: `#D4AF37`
- Champagne text: `#F2EAD7`
- Soft gray: `#A8A8A8`

Official logos must be used (never generic infinity-heart approximations).

---

## Stack

- Next.js 15 (App Router)
- Supabase (Auth + Postgres + RLS)
- Drizzle ORM
- Resend (transactional email)
- Vercel AI SDK + `@ai-sdk/xai` (Grok)
- nanoid (share tokens)

---

*Documentation generated: July 30, 2026*