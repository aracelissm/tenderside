# Secure RLS Function Patterns

Reference for every Postgres function that touches TenderSide data.

## Decision tree

```
Does the public (anon) need this data?
  YES → SECURITY DEFINER RPC
        • Validate token shape
        • Return minimal columns only
        • Fail closed (empty set / false)
        • GRANT to anon + authenticated only
  NO  → SECURITY INVOKER RPC
        • Rely on table RLS
        • Assert auth (and admin if needed)
        • GRANT to authenticated only
```

## Required template (INVOKER)

```sql
CREATE OR REPLACE FUNCTION public.example_owner_op(p_id UUID)
RETURNS ...
LANGUAGE plpgsql
SECURITY INVOKER          -- RLS applies
SET search_path = public  -- no search_path attacks
AS $$
BEGIN
  PERFORM public._assert_authenticated();
  -- validate inputs
  -- SELECT/UPDATE/DELETE (RLS filters rows)
END;
$$;

REVOKE ALL ON FUNCTION public.example_owner_op(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.example_owner_op(UUID) TO authenticated;
```

## Required template (DEFINER — share only)

```sql
CREATE OR REPLACE FUNCTION public.example_public_op(p_token TEXT)
RETURNS ...
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe TEXT;
BEGIN
  BEGIN
    safe := public._assert_safe_token(p_token);
  EXCEPTION WHEN others THEN
    RETURN; -- or RETURN false
  END;
  -- join + filter revoked/expired
  -- return only non-sensitive columns
END;
$$;

REVOKE ALL ON FUNCTION public.example_public_op(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.example_public_op(TEXT) TO anon, authenticated;
```

## Internal helpers (never grant to clients)

| Function | Role |
|----------|------|
| `_assert_authenticated()` | Raises if `auth.uid()` is null |
| `_assert_admin()` | Requires JWT `user_role = admin` |
| `_assert_section_key(text)` | `^[a-z][a-z0-9_]{0,63}$` |
| `_assert_safe_token(text)` | URL-safe token, length 8–128 |

## Payload limits

| Field | Max |
|-------|-----|
| Manual title | 200 chars |
| Section body | 20,000 chars |
| `content` JSONB | ~512 KB |
| `answers` JSONB | ~256 KB |
| Share token | 8–128 chars, `[A-Za-z0-9_-]` |

## Anti-patterns (do not use)

1. `SECURITY DEFINER` without `SET search_path`
2. Granting DEFINER functions to `PUBLIC`
3. Dynamic SQL (`EXECUTE format(...)`) with user input
4. Returning `user_id` / `answers` / emails from public share RPCs
5. Trusting client-supplied `user_id` instead of `auth.uid()`
6. Admin checks only in the app (also enforce in SQL / RLS)

## App call pattern

```ts
// User session client — JWT flows into INVOKER + RLS
const supabase = await createClient();
await supabase.rpc("list_my_manuals");

// Public share — anon is fine; DEFINER RPC validates token
await supabase.rpc("get_manual_by_share_token", { p_token: token });
```

Never use the **service role** key from the browser or for routine user ops.
Service role bypasses RLS and is reserved for trusted server jobs only.
