# Database Schema & RLS

Authoritative policies live in migrations **`007`** (RLS) and **`009`** (functions).
Tables are created in **`001`–`003`**.

---

## Tables

### profiles
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| user_id | uuid UNIQUE → auth.users | |
| email | text | synced from auth |
| display_name | text | |
| role | text | `user` \| `admin`, default `user` |
| created_at / updated_at | timestamptz | |

Trigger: `on_auth_user_created` → insert profile.

### waitlist
| Column | Type |
|--------|------|
| id | uuid PK |
| email | text UNIQUE |
| name | text |
| created_at | timestamptz |

### admin_logs
| Column | Type |
|--------|------|
| id | uuid PK |
| admin_id | uuid → auth.users |
| action | text |
| target | text |
| metadata | jsonb |
| created_at | timestamptz |

### manuals
| Column | Type |
|--------|------|
| id | uuid PK |
| user_id | uuid → auth.users |
| title | text |
| content | jsonb | section map |
| answers | jsonb | questionnaire |
| is_published | boolean |
| created_at / updated_at | timestamptz |

### share_tokens
| Column | Type |
|--------|------|
| id | uuid PK |
| token | text UNIQUE |
| manual_id | uuid → manuals |
| created_by | uuid → auth.users |
| expires_at | timestamptz nullable |
| revoked_at | timestamptz nullable |
| view_count | int |
| last_viewed_at | timestamptz |
| created_at | timestamptz |

---

## RLS matrix (007)

| Table | anon | authenticated | admin (`user_role` JWT) |
|-------|------|---------------|-------------------------|
| profiles | — | own R/U; insert as `user` | R all |
| waitlist | INSERT | INSERT | R + D |
| admin_logs | — | — | I (own admin_id) + R |
| manuals | — | own CRUD | R all |
| share_tokens | — | own CRUD if owns manual | R all |

All tables: `ENABLE` + **`FORCE`** Row Level Security.

Public manual read goes **only** through:

- `get_manual_by_share_token(token)`
- `record_share_view(token)`

---

## Function security (009)

| Kind | Examples | RLS |
|------|----------|-----|
| **INVOKER** | `list_my_manuals`, `upsert_my_manual`, `admin_*` | Applies |
| **DEFINER** | `get_manual_by_share_token`, `record_share_view`, share create/revoke/extend | Controlled bypass |

Every function: `SET search_path = public`, input asserts, `REVOKE ALL FROM PUBLIC`.

---

## JWT claim

Hook: `custom_access_token_hook` (`005`)

```json
{ "user_role": "admin" | "user" }
```

Admin policies:

```sql
(auth.jwt() ->> 'user_role') = 'admin'
```

---

## Promote admin

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'you@example.com';
```

Then refresh the session so the claim updates.
