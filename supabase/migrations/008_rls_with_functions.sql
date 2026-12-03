-- TenderSide: RLS-aware Postgres functions
--
-- Pattern:
--   SECURITY INVOKER  → runs as the calling user → RLS policies apply
--   SECURITY DEFINER  → runs as owner → only for controlled public share RPCs
--
-- Owner operations use INVOKER so policies in 007 stay authoritative.
-- Public share resolution stays DEFINER (locked down in 004).

-- ═══════════════════════════════════════════════════════════════
-- 1. Owner: list my manuals (INVOKER → manuals_select_own)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.list_my_manuals()
RETURNS SETOF public.manuals
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT *
  FROM public.manuals
  ORDER BY updated_at DESC;
$$;

REVOKE ALL ON FUNCTION public.list_my_manuals() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_my_manuals() TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 2. Owner: get one manual by id (INVOKER)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.get_my_manual(p_id UUID)
RETURNS public.manuals
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT *
  FROM public.manuals
  WHERE id = p_id
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_manual(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_manual(UUID) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 3. Owner: upsert / create manual (INVOKER → insert/update policies)
-- ═══════════════════════════════════════════════════════════════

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
  result public.manuals;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.manuals (user_id, title, content, answers, is_published)
    VALUES (auth.uid(), p_title, p_content, p_answers, p_is_published)
    RETURNING * INTO result;
  ELSE
    UPDATE public.manuals
    SET
      title = COALESCE(p_title, title),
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

REVOKE ALL ON FUNCTION public.upsert_my_manual(UUID, TEXT, JSONB, JSONB, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_my_manual(UUID, TEXT, JSONB, JSONB, BOOLEAN) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 4. Owner: update a single section in content JSONB (INVOKER)
-- ═══════════════════════════════════════════════════════════════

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
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  -- Section keys: lowercase letters, numbers, underscore only
  IF p_section_key IS NULL OR p_section_key !~ '^[a-z][a-z0-9_]{0,63}$' THEN
    RAISE EXCEPTION 'invalid_section_key' USING ERRCODE = '22023';
  END IF;
  safe_key := p_section_key;

  UPDATE public.manuals
  SET content = jsonb_set(
    COALESCE(content, '{}'::jsonb),
    ARRAY[safe_key],
    to_jsonb(COALESCE(p_section_body, '')),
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

REVOKE ALL ON FUNCTION public.update_my_manual_section(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_my_manual_section(UUID, TEXT, TEXT) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 5. Owner: list my share tokens (INVOKER)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.list_my_share_tokens(p_manual_id UUID DEFAULT NULL)
RETURNS SETOF public.share_tokens
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT *
  FROM public.share_tokens
  WHERE (p_manual_id IS NULL OR manual_id = p_manual_id)
  ORDER BY created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.list_my_share_tokens(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_my_share_tokens(UUID) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 6. Admin: list waitlist (INVOKER → waitlist_select_admin via JWT)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.admin_list_waitlist(p_limit INTEGER DEFAULT 200)
RETURNS SETOF public.waitlist
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(auth.jwt() ->> 'user_role', '') <> 'admin' THEN
    RAISE EXCEPTION 'admin_required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT *
  FROM public.waitlist
  ORDER BY created_at DESC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 200), 500));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_waitlist(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_waitlist(INTEGER) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 7. Admin: delete waitlist row + audit (INVOKER)
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.admin_delete_waitlist_entry(p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  target_email TEXT;
  deleted_count INTEGER;
BEGIN
  IF COALESCE(auth.jwt() ->> 'user_role', '') <> 'admin' THEN
    RAISE EXCEPTION 'admin_required' USING ERRCODE = '42501';
  END IF;

  SELECT email INTO target_email FROM public.waitlist WHERE id = p_id;

  DELETE FROM public.waitlist WHERE id = p_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;

  IF deleted_count > 0 THEN
    INSERT INTO public.admin_logs (admin_id, action, target, metadata)
    VALUES (
      auth.uid(),
      'delete_waitlist_entry',
      COALESCE(target_email, p_id::text),
      jsonb_build_object('waitlist_id', p_id)
    );
  END IF;

  RETURN deleted_count > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_waitlist_entry(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_waitlist_entry(UUID) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- Notes
-- ═══════════════════════════════════════════════════════════════
-- • INVOKER functions inherit the caller's JWT → RLS policies apply.
-- • DEFINER share RPCs (get_manual_by_share_token, record_share_view,
--   create_share_token, revoke_share_token, extend_share_token) remain
--   the only bypass paths and are locked in 004.
-- • From the app: supabase.rpc('list_my_manuals') with the user session.
