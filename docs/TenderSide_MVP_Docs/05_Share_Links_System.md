# TenderSide – Private Share Links System

Complete reference for creating, expiring, revoking, and analyzing private share links.

---

## 1. Core Concepts

- Every share link is a unique, unguessable token (`nanoid(32)`)
- Links can have an expiration date
- Links can be manually revoked by the owner
- Views are tracked (`view_count` + `last_viewed_at`)
- Access is controlled via RLS + server-side validation

---

## 2. Database Columns (share_tokens)

| Column          | Type         | Purpose                              |
|-----------------|--------------|--------------------------------------|
| `token`         | text         | The public share token               |
| `manual_id`     | uuid         | Which manual is being shared         |
| `created_by`    | uuid         | Owner of the link                    |
| `expires_at`    | timestamptz  | Optional expiration                  |
| `revoked_at`    | timestamptz  | When the link was revoked (null = active) |
| `view_count`    | integer      | How many times it was opened         |
| `last_viewed_at`| timestamptz  | Most recent view                     |
| `created_at`    | timestamptz  | When the link was created            |

---

## 3. Validity Rules

A share token is valid only when **all** of the following are true:

1. The token exists
2. `revoked_at IS NULL`
3. `expires_at IS NULL` **OR** `expires_at > NOW()`

---

## 4. Key Functions

### Create Share Link
- Generates a 32-character token
- Optionally sets expiration (default 30 days)
- Returns the full private URL

### Validate Token
- `getManualByShareToken(token)`
- Returns the manual only if the token is still valid
- Used in `/share/[token]`

### Track View
- Increments `view_count`
- Updates `last_viewed_at`

### Revoke Link
- Sets `revoked_at = NOW()`
- Only the owner can revoke

---

## 5. Recommended User Flow

1. User finishes their Human Manual
2. Clicks “Share My Manual”
3. System creates a private link (with optional expiration)
4. User copies the link and sends it
5. Recipient opens `/share/[token]`
6. System validates token → tracks view → shows invitation / manual
7. Owner can later revoke the link or see analytics

---

## 6. Analytics Dashboard (Recommended Metrics)

- Total active links
- Total views across all links
- Per-link breakdown:
  - Views
  - Last viewed
  - Status (Active / Expired / Revoked)
  - Created date
- Quick actions: Copy link / Revoke

---

## 7. Security Notes

- Tokens are long and unguessable (`nanoid(32)`)
- RLS ensures users can only manage their own tokens
- Public access to manuals is only allowed through a valid, non-revoked, non-expired token
- Always validate on the server (do not rely only on RLS for critical access control)

---

*Last updated: July 30, 2026*