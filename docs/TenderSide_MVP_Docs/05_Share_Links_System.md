# Share Links System

Private, revocable links so someone can read a Manual without an account.

---

## Model

- One Manual → many `share_tokens`
- Token is URL-safe (`A–Z a–z 0–9 _ -`), length 8–128
- Valid when: `revoked_at IS NULL` AND (`expires_at IS NULL` OR future)
- Public never SELECTs `manuals` / `share_tokens` tables directly

---

## RPCs

| Function | Security | Caller |
|----------|----------|--------|
| `create_share_token(manual_id, expires_at?)` | DEFINER | authenticated owner |
| `revoke_share_token(token)` | DEFINER | owner |
| `extend_share_token(token, days?)` | DEFINER | owner (days 1–365) |
| `get_manual_by_share_token(token)` | DEFINER | anon + authenticated |
| `record_share_view(token)` | DEFINER | anon + authenticated |
| `list_my_share_tokens(manual_id?)` | INVOKER | authenticated |

App wrappers: `lib/db/share.ts`, `lib/db/share-tokens.ts`

---

## Recipient path

```
GET /share/[token]/view
  → getManualByShareToken(token)   # RPC
  → notFound() if invalid
  → TrackShareView fires POST /api/share/[token]/view
      → recordShareView(token)
```

Response payload: `id`, `title`, `content`, timestamps only
(no `user_id`, no `answers`, no email)

---

## Owner path (wire UI to these)

```ts
import { createShareToken, revokeShareToken, extendShareToken } from "@/lib/db/share-tokens";

const link = await createShareToken(manualId, expiresAt);
await revokeShareToken(token);
await extendShareToken(token, 30);
```

Share URL shape:

```
https://your-domain.com/share/{token}/view
```

---

## Optional Edge Functions

```
supabase/functions/get-shared-manual
supabase/functions/share-view
```

Same RPCs; useful if you want a non-Next consumer.

---

## Security notes

- Token alphabet enforced in SQL (`_assert_safe_token`) and TS (`isSafeTokenShape`)
- Invalid / revoked / expired all look the same to clients
- View count is best-effort; add edge rate limits before public launch traffic
