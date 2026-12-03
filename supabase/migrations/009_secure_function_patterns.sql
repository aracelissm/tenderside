-- TenderSide: Secure RLS function patterns (hardening pass)
-- Applies consistent rules to INVOKER + DEFINER functions.
--
-- Rules encoded here:
--   1. SET search_path = public   (no search_path injection)
--   2. Validate inputs early     (fail closed)
--   3. REVOKE FROM PUBLIC        (explicit grants only)
--   4. INVOKER for user data     (RLS is the authority)
--   5. DEFINER only for share    (minimal surface, no owner fields)
--   6. Admin ops check JWT claim before work
--   7. No dynamic SQL            (no EXECUTE format(...))

-- ═══════════════════════════════════════════════════════════════
-- Shared validators (internal — not granted to clients)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public._assert_authenticated()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;
  RETURN uid;
END;
$$;

CREATE OR REPLACE FUNCTION public._assert_admin()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  uid UUID;
BEGIN
  uid := public._assert_authenticated();
  IF COALESCE(auth.jwt() ->> 'user_role', '') <> 'admin' THEN
    RAISE EXCEPTION 'admin_required' USING ERRCODE = '42501';
  END IF;
  RETURN uid;
END;
$$;

CREATE OR REPLACE FUNCTION public._assert_section_key(p_key TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
BEGIN
  IF p_key IS NULL OR p_key !~ '^[a-z][a-z0-9_]{0,63}$' THEN
    RAISE EXCEPTION 'invalid_section_key' USING ERRCODE = '22023';
  END IF;
  RETURN p_key;
END;
$$;

CREATE OR REPLACE FUNCTION public._assert_safe_token(p_token TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
STRICT
SET search_path = public
AS $$
BEGIN
  IF length(p_token) <> length(btrim(p_token)) THEN
    RAISE EXCEPTION 'invalid_token' USING ERRCODE = '22023';
  END IF;
  IF length(p_token) < 8 OR length(p_token) > 128 THEN
    RAISE EXCEPTION 'invalid_token' USING ERRCODE = '22023';
  END IF;
  IF p_token !~ '^[A-Za-z0-9_-]+$' THEN
    RAISE EXCEPTION 'invalid_token' USING ERRCODE = '22023';
  END IF;
  RETURN p_token;
END;
$$;

REVOKE ALL ON FUNCTION public._assert_authenticated() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._assert_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._assert_section_key(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._assert_safe_token(TEXT) FROM PUBLIC, anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- INVOKER: owner manuals (RLS applies)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.list_my_manuals()
RETURNS SETOF public.manuals
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  PERFORM public._assert_authenticated();
  RETURN QUERY
  SELECT * FROM public.manuals ORDER BY updated_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_manual(p_id UUID)
RETURNS public.manuals
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  result public.manuals;
BEGIN
  PERFORM public._assert_authenticated();
  IF p_id IS NULL THEN
    RAISE EXCEPTION 'invalid_id' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO result FROM public.manuals WHERE id = p_id LIMIT 1;
  -- RLS returns zero rows if not owner → treat as not found
  RETURN result; -- may be NULL
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_my_manual(
  p_id UUID DEFAULT NULL,
  p_title TEXT DEFAULT 'My Human Manual',
  p_content JSONB DEFAULT '{}'::jsonb,
  p_answers JSONB DEFAULT '{}'::jsonb,
  p_is_published BOOLEAN DEFAULT false
)
RETURNS public.manuals
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  uid UUID;
  result public.manuals;
  safe_title TEXT;
BEGIN
  uid := public._assert_authenticated();

  safe_title := left(COALESCE(NULLIF(btrim(p_title), ''), 'My Human Manual'), 200);

  -- Reject oversized payloads (DoS guard)
  IF pg_column_size(COALESCE(p_content, '{}'::jsonb)) > 512000 THEN
    RAISE EXCEPTION 'content_too_large' USING ERRCODE = '22023';
  END IF;
  IF pg_column_size(COALESCE(p_answers, '{}'::jsonb)) > 256000 THEN
    RAISE EXCEPTION 'answers_too_large' USING ERRCODE = '22023';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.manuals (user_id, title, content, answers, is_published)
    VALUES (
      uid,
      safe_title,
      COALESCE(p_content, '{}'::jsonb),
      COALESCE(p_answers, '{}'::jsonb),
      COALESCE(p_is_published, false)
    )
    RETURNING * INTO result;
  ELSE
    UPDATE public.manuals
    SET
      title = safe_title,
      content = COALESCE(p_content, content),
      answers = COALESCE(p_answers, answers),
      is_published = COALESCE(p_is_published, is_published)
    WHERE id = p_id
    RETURNING * INTO result;

    IF result.id IS NULL THEN
      RAISE EXCEPTION 'not_found_or_forbidden' USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_my_manual_section(
  p_manual_id UUID,
  p_section_key TEXT,
  p_section_body TEXT
)
RETURNS public.manuals
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  result public.manuals;
  safe_key TEXT;
  safe_body TEXT;
BEGIN
  PERFORM public._assert_authenticated();

  IF p_manual_id IS NULL THEN
    RAISE EXCEPTION 'invalid_id' USING ERRCODE = '22023';
  END IF;

  safe_key := public._assert_section_key(p_section_key);
  safe_body := left(COALESCE(p_section_body, ''), 20000);

  UPDATE public.manuals
  SET content = jsonb_set(
    COALESCE(content, '{}'::jsonb),
    ARRAY[safe_key],
    to_jsonb(safe_body),
    true
  )
  WHERE id = p_manual_id
  RETURNING * INTO result;

  IF result.id IS NULL THEN
    RAISE EXCEPTION 'not_found_or_forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_my_share_tokens(p_manual_id UUID DEFAULT NULL)
RETURNS SETOF public.share_tokens
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  PERFORM public._assert_authenticated();
  RETURN QUERY
  SELECT *
  FROM public.share_tokens
  WHERE (p_manual_id IS NULL OR manual_id = p_manual_id)
  ORDER BY created_at DESC;
END;
$$;

-- ═══════════════════════════════════════════════════════════════
-- INVOKER: admin (JWT claim + RLS)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.admin_list_waitlist(p_limit INTEGER DEFAULT 200)
RETURNS SETOF public.waitlist
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  lim INTEGER;
BEGIN
  PERFORM public._assert_admin();
  lim := GREATEST(1, LEAST(COALESCE(p_limit, 200), 500));

  RETURN QUERY
  SELECT * FROM public.waitlist
  ORDER BY created_at DESC
  LIMIT lim;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_waitlist_entry(p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  uid UUID;
  target_email TEXT;
  deleted_count INTEGER;
BEGIN
  uid := public._assert_admin();

  IF p_id IS NULL THEN
    RAISE EXCEPTION 'invalid_id' USING ERRCODE = '22023';
  END IF;

  SELECT email INTO target_email FROM public.waitlist WHERE id = p_id;

  DELETE FROM public.waitlist WHERE id = p_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;

  IF deleted_count > 0 THEN
    INSERT INTO public.admin_logs (admin_id, action, target, metadata)
    VALUES (
      uid,
      'delete_waitlist_entry',
      COALESCE(target_email, p_id::text),
      jsonb_build_object('waitlist_id', p_id)
    );
  END IF;

  RETURN deleted_count > 0;
END;
$$;

-- ═══════════════════════════════════════════════════════════════
-- DEFINER: public share (minimal surface — already in 004, re-affirmed)
-- Fail closed on bad tokens (empty / false, not detailed errors)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.get_manual_by_share_token(p_token TEXT)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe TEXT;
BEGIN
  BEGIN
    safe := public._assert_safe_token(p_token);
  EXCEPTION WHEN others THEN
    RETURN;
  END;

  RETURN QUERY
  SELECT m.id, m.title, m.content, m.created_at, m.updated_at
  FROM public.manuals m
  INNER JOIN public.share_tokens st ON st.manual_id = m.id
  WHERE st.token = safe
    AND st.revoked_at IS NULL
    AND (st.expires_at IS NULL OR st.expires_at > NOW())
  LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_share_view(p_token TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe TEXT;
  updated_count INTEGER;
BEGIN
  BEGIN
    safe := public._assert_safe_token(p_token);
  EXCEPTION WHEN others THEN
    RETURN false;
  END;

  UPDATE public.share_tokens
  SET view_count = view_count + 1,
      last_viewed_at = NOW()
  WHERE token = safe
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > NOW());

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

-- ═══════════════════════════════════════════════════════════════
-- Grants (least privilege)
-- ═══════════════════════════════════════════════════════════════

REVOKE ALL ON FUNCTION public.list_my_manuals() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_manual(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.upsert_my_manual(UUID, TEXT, JSONB, JSONB, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_my_manual_section(UUID, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_my_share_tokens(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_waitlist(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_waitlist_entry(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_manual_by_share_token(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_share_view(TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.list_my_manuals() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_manual(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_my_manual(UUID, TEXT, JSONB, JSONB, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_my_manual_section(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_share_tokens(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_waitlist(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_waitlist_entry(UUID) TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_manual_by_share_token(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_share_view(TEXT) TO anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- Pattern checklist (keep when adding new functions)
-- ═══════════════════════════════════════════════════════════════
-- [ ] SECURITY INVOKER for anything that touches user-owned rows
-- [ ] SECURITY DEFINER only when public must not SELECT the table
-- [ ] SET search_path = public on every function
-- [ ] _assert_authenticated / _assert_admin at the top
-- [ ] Validate UUIDs, keys, tokens, payload sizes
-- [ ] No EXECUTE / format() dynamic SQL
-- [ ] REVOKE ALL FROM PUBLIC; GRANT only needed roles
-- [ ] DEFINER returns minimal columns; fail closed (empty/false)
-- [ ] Prefer RLS policies as the real gate; functions are the API
