-- Kesiapan pilot dibaca saat render; tidak membuat sesi atau mengambil kunci jawaban.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
CREATE FUNCTION public.journey_readiness_v1(p_user uuid, p_lesson text, p_revision text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE r journey_private.revisions;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=p_user) OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id=p_user AND role='banned') THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;
  SELECT * INTO r FROM journey_private.revisions
    WHERE lesson_slug=p_lesson AND revision=p_revision AND status='published';
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM public.study_lessons WHERE slug=p_lesson AND status='published')
    OR (SELECT count(*) FROM journey_private.activity_keys WHERE revision_id=r.id)<>3 THEN
    RAISE EXCEPTION 'REVISION_UNAVAILABLE';
  END IF;
  RETURN jsonb_build_object('revision',r.revision,'keyVersion',r.key_version);
END $$;
REVOKE ALL ON FUNCTION public.journey_readiness_v1(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.journey_readiness_v1(uuid,text,text) TO service_role;
COMMIT;
