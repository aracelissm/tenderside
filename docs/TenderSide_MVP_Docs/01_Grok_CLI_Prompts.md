# TenderSide MVP – Grok CLI Prompts

This file contains all the ready-to-use `xai` / Grok CLI prompts generated during the MVP implementation discussions.

Copy and paste any of these directly into your terminal when using the Grok coding agent.

---

## 1. Waitlist Confirmation Flow

### Full Waitlist Implementation
```bash
xai "Implement the complete TenderSide waitlist flow:

1. Create lib/email/waitlist.ts with a beautiful dark + gold branded confirmation email that uses the official logo at /logos/Tenderside-Logo.png
2. Create app/actions/waitlist.ts Server Action that validates the email, saves it to a Supabase 'waitlist' table, and sends the confirmation email
3. Create components/WaitlistForm.tsx with elegant dark styling, loading/success/error states
4. Also give me the exact SQL to create the waitlist table with proper RLS

Brand colors: background #0B0B0D, gold #D4AF37, champagne text. Keep the tone calm and premium."
```

### Add Official Logo to Email
```bash
xai "Update lib/email/waitlist.ts so the confirmation email uses the official TenderSide logo.

Use this image path: /logos/Tenderside-Logo.png (or the horizontal version if preferred).

Keep the dark premium design (background #0B0B0D, gold accents). Make the logo nicely centered and properly sized (around 64–80px wide for the symbol version)."
```

---

## 2. Admin Waitlist Page

### Basic Admin Page
```bash
xai "Create a simple but elegant admin page at app/admin/waitlist/page.tsx to view the TenderSide waitlist.

Requirements:
- Only accessible to authenticated users (protect it)
- Fetch all entries from the 'waitlist' table in Supabase, ordered by newest first
- Display: email, name (if available), and signup date
- Clean dark design matching TenderSide brand (background #0B0B0D, gold accents #D4AF37, champagne text)
- Show total number of people on the waitlist at the top
- Make the table responsive and easy to read
- Add a simple search/filter by email if possible

Use Server Components where possible and keep the code clean."
```

### With Pagination + Delete
```bash
xai "Create a protected admin waitlist page at app/admin/waitlist/page.tsx for TenderSide with the following features:

1. Authentication protection – only logged-in users can access it
2. Fetch waitlist entries from Supabase ordered by newest first
3. Show total number of people on the waitlist
4. Table with: Name, Email, Date Joined, Actions
5. Pagination (12 items per page)
6. Ability to delete individual entries (with confirmation)
7. Search/filter by name or email
8. Dark premium design matching TenderSide brand
9. Fully responsive
10. Clean loading and empty states

Use Server Components + Server Actions. Keep the code clean and production-ready."
```

### With Role-Based Access Control
```bash
xai "Create a protected admin waitlist page at app/admin/waitlist/page.tsx for TenderSide with full role-based access control.

Requirements:

1. Role-based access control:
   - Only users with the role 'admin' can access this page
   - Redirect non-admin users to the homepage or a 403 page
   - Check the role from the user's profile in Supabase

2. Features:
   - Show total number of people on the waitlist
   - Table with: Name, Email, Date Joined, Actions
   - Pagination (12 items per page)
   - Search/filter by name or email
   - Delete individual entries (with confirmation)
   - Optimistic UI updates when deleting

3. Design:
   - Dark premium TenderSide style
   - Background: #0B0B0D
   - Gold accents: #D4AF37
   - Clean, elegant, and calm UI
   - Fully responsive

4. Technical:
   - Use Next.js App Router best practices
   - Server Components + Server Actions
   - Secure Server Actions (only admins can delete)

Also create a simple helper function to check if the current user is an admin."
```

### With Audit Logging
```bash
xai "Create a complete admin waitlist system for TenderSide at app/admin/waitlist/page.tsx with the following features:

1. Role-based access control:
   - Only users with role 'admin' can access the page
   - Redirect non-admins

2. Waitlist management:
   - Show total count of people on the waitlist
   - Table with Name, Email, Date Joined, Actions
   - Pagination (12 items per page)
   - Search by name or email
   - Delete individual entries with confirmation
   - Optimistic UI updates

3. Audit Logging:
   - Create an 'admin_logs' table
   - Log every important admin action (especially deletions)
   - Log should include: admin user id, action type, target email/id, timestamp, and optional metadata
   - Show a simple 'Recent Admin Activity' section on the page (last 10 actions)

4. Design:
   - Dark premium TenderSide style
   - Background #0B0B0D, gold #D4AF37
   - Clean, elegant, calm, and fully responsive

5. Technical requirements:
   - Use Next.js App Router best practices
   - Server Components + Server Actions
   - Secure Server Actions (only admins can delete or view logs)
   - Proper loading and empty states

Also provide:
- The SQL to create the admin_logs table
- A reusable logAdminAction() helper function"
```

---

## 3. Database & RLS

### Waitlist Table + RLS
```bash
xai "Create the Supabase SQL for a waitlist table with the following columns: id (uuid primary key), email (text unique not null), name (text optional), created_at (timestamptz default now). Also add proper RLS policies so the public can insert but only the service role / admins can read the data."
```

### Full RLS Policies
```bash
xai "Generate complete and secure Row Level Security (RLS) policies for TenderSide covering these tables:

1. profiles
2. waitlist
3. admin_logs

Rules:
- Public can INSERT into waitlist
- Only users with role = 'admin' can SELECT and DELETE from waitlist
- Only admins can INSERT and SELECT from admin_logs
- Users can only view and update their own profile
- Write clean, production-ready SQL"
```

### Manuals + Share Tokens RLS
```bash
xai "Add complete Row Level Security (RLS) policies for the manuals and share_tokens tables in TenderSide:

Manuals:
- Users can only SELECT, INSERT, UPDATE, DELETE their own manuals

Share Tokens:
- Users can only manage (SELECT, INSERT, DELETE) tokens they created
- Also add a policy that allows public users to view a manual if a valid (non-expired) share token exists

Write clean, production-ready SQL."
```

---

## 4. Share Links System

### Expiration Logic
```bash
xai "Implement share token expiration logic for TenderSide:

1. Add expires_at column to share_tokens if it doesn't exist
2. Update the createShareLink Server Action so it accepts an optional expiresInDays parameter (default 30 days)
3. Create a helper getManualByShareToken that only returns the manual if the token is valid and not expired
4. Update the RLS policy so public access only works for non-expired tokens
5. Keep the code clean and type-safe"
```

### Revocation Feature
```bash
xai "Add manual link revocation feature to TenderSide share tokens:

1. Add a revoked_at column to the share_tokens table
2. Update the getManualByShareToken helper so it only returns the manual if the token is not revoked and not expired
3. Create a Server Action revokeShareLink(tokenId) that only the owner can call
4. Update the RLS policy to respect the revoked_at field
5. Keep everything type-safe and secure"
```

### Analytics Dashboard
```bash
xai "Build a complete Share Link Analytics feature for TenderSide:

1. Add last_viewed_at column to share_tokens
2. Create trackShareView(token) helper that increments view_count and updates last_viewed_at
3. Create a dashboard page at app/dashboard/share-links/page.tsx that shows:
   - Summary cards (Active Links, Total Views)
   - Detailed table of the user's share links with status, views, last viewed, and revoke action
4. Protect the page so users only see their own links
5. Use TenderSide dark + gold design language
6. Make it responsive and elegant"
```

---

## 5. Helper Functions

### Is Admin Helper
```bash
xai "Create a helper function in lib/auth/is-admin.ts that checks if the currently authenticated user has the role 'admin'. Use Supabase. Return true or false."
```

### Audit Log Helper
```bash
xai "Create a reusable helper function logAdminAction in lib/admin/log-action.ts that records admin actions into the admin_logs table. It should accept action type, target, and optional metadata."
```

---

*Last updated: July 30, 2026*