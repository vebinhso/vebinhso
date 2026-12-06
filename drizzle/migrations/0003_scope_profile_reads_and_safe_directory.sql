DROP POLICY IF EXISTS profiles_authenticated_select ON public.profiles;
DROP POLICY IF EXISTS profiles_self_select ON public.profiles;
CREATE POLICY profiles_self_select ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE SELECT ON public.profiles FROM anon;
GRANT SELECT ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.list_visible_profiles(
  _user_ids uuid[] DEFAULT NULL,
  _query text DEFAULT NULL,
  _username_only boolean DEFAULT false
)
RETURNS TABLE (
  user_id uuid,
  username text,
  display_name text,
  avatar_url text,
  created_at timestamptz,
  house_privacy text,
  house_name text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT p.user_id, p.username, p.display_name, p.avatar_url, p.created_at, p.house_privacy, p.house_name
  FROM public.profiles AS p
  WHERE (_user_ids IS NULL OR p.user_id = ANY(_user_ids))
    AND (
      _query IS NULL
      OR length(btrim(_query)) < 2
      OR (CASE WHEN _username_only
          THEN p.username ILIKE ('%' || left(btrim(_query), 40) || '%')
          ELSE p.username ILIKE ('%' || left(btrim(_query), 40) || '%')
            OR coalesce(p.display_name, '') ILIKE ('%' || left(btrim(_query), 40) || '%')
        END)
    )
  ORDER BY p.username
  LIMIT CASE WHEN _query IS NOT NULL AND _user_ids IS NULL THEN 24 ELSE 10000 END;
END;
$$;

REVOKE ALL ON FUNCTION public.list_visible_profiles(uuid[], text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_visible_profiles(uuid[], text, boolean) TO authenticated;