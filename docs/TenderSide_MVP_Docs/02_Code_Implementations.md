# Code Implementations (current repo)

Pointers to the **live** files rather than outdated paste blocks.

---

## Auth

| Concern | File |
|---------|------|
| Browser client | `lib/supabase/client.ts` |
| Server client | `lib/supabase/server.ts` |
| Session refresh helper | `lib/supabase/session.ts` |
| Network boundary (auth gates) | `proxy.ts` (Next 16; was middleware.ts) |
| Service role (server only) | `lib/supabase/admin.ts` |
| Root middleware | `middleware.ts` |
| Magic link + signOut | `app/actions/auth.ts` |
| Callback | `app/auth/callback/route.ts` |
| Login UI | `app/login/page.tsx` |
| Profile / requireAdmin | `lib/auth/profile.ts` |
| JWT claims + diagnostics | `lib/auth/jwt.ts` |
| **Verified** JWT | `lib/auth/verify-jwt.ts` |
| API guards | `lib/auth/api-guard.ts` |
| Refresh claim | `lib/auth/refresh-role.ts` |

### Pattern: protected API

```ts
import { withVerifiedUser, withVerifiedAdmin } from "@/lib/auth/api-guard";

export const GET = withVerifiedUser(async (req, { userId, claims }) => {
  return Response.json({ userId, user_role: claims.user_role });
});
```

### Pattern: server action admin

```ts
import { requireAdmin } from "@/lib/auth/profile";

export async function dangerousAdminOp() {
  "use server";
  await requireAdmin();
  // ...
}
```

---

## Data access (RPC wrappers)

| Domain | File |
|--------|------|
| Manuals | `lib/db/manuals.ts` |
| Share resolve / views | `lib/db/share.ts` |
| Share create / revoke / extend | `lib/db/share-tokens.ts` |
| Admin waitlist | `lib/db/admin-waitlist.ts` |

Always use the **user session** client so INVOKER RPCs + RLS apply.
Never call service role from the browser.

---

## Admin UI

| Page | File |
|------|------|
| Shell + role gate | `app/admin/layout.tsx` |
| Home | `app/admin/page.tsx` |
| Waitlist | `app/admin/waitlist/page.tsx` |
| JWT verify | `app/admin/verify-claims/page.tsx` |
| Delete action | `app/actions/admin.ts` |

---

## Share recipient

| Piece | File |
|-------|------|
| View page | `app/share/[token]/view/page.tsx` |
| Not found | `app/share/[token]/not-found.tsx` |
| Track view | `components/mvp/TrackShareView.tsx` |
| View API | `app/api/share/[token]/view/route.ts` |

---

## Migrations

All under `supabase/migrations/001` → `009`.
See `08_Implementation_Order.md`.
