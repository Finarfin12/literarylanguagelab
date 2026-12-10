-- Lesson journey pilot. New isolated tables only; no legacy data writes.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
DO $$ BEGIN
  IF to_regnamespace('journey_private') IS NOT NULL OR to_regclass('public.journey_sessions') IS NOT NULL
    OR to_regclass('public.journey_activity_results') IS NOT NULL THEN
    RAISE EXCEPTION 'JOURNEY_SCHEMA_ALREADY_EXISTS';
  END IF;
END $$;
CREATE SCHEMA IF NOT EXISTS journey_private;
REVOKE ALL ON SCHEMA journey_private FROM PUBLIC, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA journey_private
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA journey_private
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;

CREATE TABLE journey_private.revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_slug text NOT NULL REFERENCES public.study_lessons(slug),
  revision text NOT NULL,
  key_version text NOT NULL CHECK (key_version ~ '^[0-9a-f]{64}$'),
  manifest jsonb NOT NULL CHECK (jsonb_typeof(manifest) = 'object'),
  status text NOT NULL CHECK (status IN ('draft','published','retired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lesson_slug, revision)
);
CREATE TABLE journey_private.activity_keys (
  revision_id uuid NOT NULL REFERENCES journey_private.revisions(id),
  activity_id text NOT NULL,
  ordinal integer NOT NULL CHECK (ordinal BETWEEN 1 AND 3),
  type text NOT NULL CHECK (type IN ('mcq','cloze','order','match')),
  prompt jsonb NOT NULL CHECK (jsonb_typeof(prompt) = 'object'),
  answer jsonb NOT NULL CHECK (jsonb_typeof(answer) = 'object'),
  explanation text NOT NULL,
  option_rationales jsonb NOT NULL DEFAULT '{}'::jsonb,
  expected_display text NOT NULL,
  PRIMARY KEY (revision_id, activity_id), UNIQUE (revision_id, ordinal)
);
CREATE TABLE public.journey_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_slug text NOT NULL REFERENCES public.study_lessons(slug),
  revision_id uuid NOT NULL REFERENCES journey_private.revisions(id),
  key_version text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','finished')),
  summary jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz,
  UNIQUE (id, revision_id),
  CHECK ((status='active' AND summary IS NULL AND finished_at IS NULL)
    OR (status='finished' AND summary IS NOT NULL AND finished_at IS NOT NULL))
);
CREATE UNIQUE INDEX journey_one_active
  ON public.journey_sessions(user_id, lesson_slug, revision_id) WHERE status='active';
CREATE INDEX journey_resume ON public.journey_sessions(user_id, lesson_slug, revision_id, created_at DESC);
CREATE TABLE public.journey_activity_results (
  session_id uuid NOT NULL,
  revision_id uuid NOT NULL,
  activity_id text NOT NULL,
  first_operation text NOT NULL CHECK (first_operation IN ('answer','reveal')),
  response jsonb,
  result jsonb NOT NULL,
  assisted boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, activity_id),
  FOREIGN KEY (session_id, revision_id) REFERENCES public.journey_sessions(id,revision_id) ON DELETE CASCADE,
  FOREIGN KEY (revision_id, activity_id) REFERENCES journey_private.activity_keys(revision_id,activity_id),
  CHECK ((first_operation='reveal' AND assisted AND response IS NULL AND result->'grade'='null'::jsonb)
    OR (first_operation='answer' AND NOT assisted AND response IS NOT NULL AND jsonb_typeof(result->'grade')='object'))
);
ALTER TABLE journey_private.revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE journey_private.activity_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journey_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journey_activity_results ENABLE ROW LEVEL SECURITY;
-- Private tables have no client policies or grants. The owner-backed RPCs below are the only server interface.
REVOKE ALL ON ALL TABLES IN SCHEMA journey_private FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON public.journey_sessions, public.journey_activity_results FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.journey_sessions, public.journey_activity_results TO authenticated;
CREATE POLICY journey_own_sessions ON public.journey_sessions FOR SELECT TO authenticated
  USING (user_id=(SELECT auth.uid()));
CREATE POLICY journey_own_results ON public.journey_activity_results FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.journey_sessions s WHERE s.id=session_id AND s.user_id=(SELECT auth.uid())));
-- No authenticated INSERT/UPDATE/DELETE policies or grants.

CREATE FUNCTION journey_private.immutable_revision() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF OLD.status<>'draft' AND (TG_OP='DELETE' OR
    (OLD.id,OLD.lesson_slug,OLD.revision,OLD.key_version,OLD.manifest,OLD.created_at)
      IS DISTINCT FROM (NEW.id,NEW.lesson_slug,NEW.revision,NEW.key_version,NEW.manifest,NEW.created_at)) THEN
    RAISE EXCEPTION 'IMMUTABLE_REVISION';
  END IF;
  IF TG_OP='UPDATE' AND OLD.status IN ('published','retired') AND
     NOT (NEW.status=OLD.status OR (OLD.status='published' AND NEW.status='retired')) THEN
    RAISE EXCEPTION 'INVALID_REVISION_TRANSITION';
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_journey_revision BEFORE UPDATE OR DELETE ON journey_private.revisions
  FOR EACH ROW EXECUTE FUNCTION journey_private.immutable_revision();
CREATE FUNCTION journey_private.immutable_key() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE parent uuid; parent_status text;
BEGIN
  parent := CASE WHEN TG_OP='DELETE' THEN OLD.revision_id ELSE NEW.revision_id END;
  SELECT status INTO parent_status FROM journey_private.revisions WHERE id=parent FOR SHARE;
  IF parent_status<>'draft' THEN
    RAISE EXCEPTION 'IMMUTABLE_ACTIVITY_KEY';
  END IF;
  IF TG_OP='UPDATE' AND OLD.revision_id<>NEW.revision_id THEN RAISE EXCEPTION 'IMMUTABLE_KEY_PARENT'; END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_journey_key BEFORE INSERT OR UPDATE OR DELETE ON journey_private.activity_keys
  FOR EACH ROW EXECUTE FUNCTION journey_private.immutable_key();
REVOKE EXECUTE ON FUNCTION journey_private.immutable_revision(), journey_private.immutable_key()
  FROM PUBLIC, anon, authenticated, service_role;
-- Start/resume is one RPC transaction. A finished session is resumed too; no implicit blank retry.
CREATE FUNCTION public.journey_resume_v1(p_user uuid,p_lesson text,p_revision text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE r journey_private.revisions; s public.journey_sessions;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=p_user) OR
     EXISTS (SELECT 1 FROM public.profiles WHERE id=p_user AND role='banned') THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text||':'||p_lesson||':'||p_revision,0));
  SELECT * INTO r FROM journey_private.revisions WHERE lesson_slug=p_lesson AND revision=p_revision;
  IF NOT FOUND OR r.status<>'published' OR NOT EXISTS
    (SELECT 1 FROM public.study_lessons WHERE slug=p_lesson AND status='published') THEN RAISE EXCEPTION 'REVISION_UNAVAILABLE'; END IF;
  SELECT * INTO s FROM public.journey_sessions WHERE user_id=p_user AND lesson_slug=p_lesson AND revision_id=r.id
    ORDER BY (status='active') DESC,created_at DESC,id DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.journey_sessions(user_id,lesson_slug,revision_id,key_version)
      VALUES(p_user,p_lesson,r.id,r.key_version) RETURNING * INTO s;
  END IF;
  SELECT * INTO r FROM journey_private.revisions WHERE id=s.revision_id FOR SHARE;
  IF r.status<>'published' OR s.key_version<>r.key_version THEN RAISE EXCEPTION 'REVISION_MISMATCH'; END IF;
  RETURN jsonb_build_object('session',to_jsonb(s),'revision',r.revision,'manifest',r.manifest,'results',
    COALESCE((SELECT jsonb_agg(result ORDER BY activity_id) FROM public.journey_activity_results WHERE session_id=s.id),'[]'::jsonb));
END $$;

-- This response is PRIVATE to the trusted adapter, never an HTTP response.
CREATE FUNCTION public.journey_private_revision_v1(p_user uuid,p_session uuid,p_revision text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE s public.journey_sessions; r journey_private.revisions;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=p_user) OR
     EXISTS (SELECT 1 FROM public.profiles WHERE id=p_user AND role='banned') THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  SELECT * INTO s FROM public.journey_sessions WHERE id=p_session AND user_id=p_user;
  IF NOT FOUND THEN RAISE EXCEPTION 'SESSION_UNAVAILABLE'; END IF;
  SELECT * INTO r FROM journey_private.revisions WHERE id=s.revision_id;
  IF r.status<>'published' OR r.revision<>p_revision OR r.key_version<>s.key_version THEN RAISE EXCEPTION 'REVISION_MISMATCH'; END IF;
  RETURN jsonb_build_object('session',to_jsonb(s),'revision',r.revision,'manifest',r.manifest,'keyVersion',r.key_version,'activities',
    (SELECT jsonb_agg(to_jsonb(k) ORDER BY ordinal) FROM journey_private.activity_keys k WHERE revision_id=r.id));
END $$;

-- One locked session serializes all first-operation writes and finish transitions.
CREATE FUNCTION public.journey_record_v1(p_user uuid,p_session uuid,p_revision text,p_key_version text,
  p_activity text,p_operation text,p_response jsonb,p_evaluation jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE s public.journey_sessions; r journey_private.revisions; a journey_private.activity_keys;
  previous public.journey_activity_results; g jsonb; v_result jsonb; shape_ok boolean := false;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=p_user) OR
     EXISTS (SELECT 1 FROM public.profiles WHERE id=p_user AND role='banned') THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  IF p_operation IS NULL OR p_operation NOT IN ('answer','reveal') THEN RAISE EXCEPTION 'INVALID_REQUEST'; END IF;
  IF octet_length(jsonb_build_object('user',p_user,'session',p_session,'revision',p_revision,'key',p_key_version,
     'activity',p_activity,'operation',p_operation,'response',p_response,'evaluation',p_evaluation)::text)>8192
     OR octet_length(p_response::text)>4000 THEN RAISE EXCEPTION 'REQUEST_TOO_LARGE'; END IF;
  SELECT * INTO s FROM public.journey_sessions WHERE id=p_session AND user_id=p_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'SESSION_UNAVAILABLE'; END IF;
  SELECT * INTO r FROM journey_private.revisions WHERE id=s.revision_id FOR SHARE;
  IF r.status IS DISTINCT FROM 'published' OR r.revision IS DISTINCT FROM p_revision
     OR r.key_version IS DISTINCT FROM s.key_version OR p_key_version IS DISTINCT FROM s.key_version THEN
    RAISE EXCEPTION 'REVISION_MISMATCH'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.study_lessons WHERE slug=s.lesson_slug AND status='published') THEN
    RAISE EXCEPTION 'LESSON_UNAVAILABLE'; END IF;
  SELECT * INTO a FROM journey_private.activity_keys WHERE revision_id=s.revision_id AND activity_id=p_activity FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ACTIVITY_UNAVAILABLE'; END IF;
  IF p_operation='reveal' THEN
    IF p_response IS NOT NULL OR p_evaluation IS NOT NULL THEN RAISE EXCEPTION 'INVALID_REQUEST'; END IF;
  ELSE
    IF jsonb_typeof(p_response) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'INVALID_REQUEST'; END IF;
    IF a.type='mcq' AND p_response - 'choice'='{}'::jsonb AND jsonb_typeof(p_response->'choice')='string' THEN
      shape_ok := length(p_response->>'choice')<=300 AND a.prompt->'options' @> jsonb_build_array(p_response->'choice');
    ELSIF a.type='cloze' AND p_response - 'blanks'='{}'::jsonb AND jsonb_typeof(p_response->'blanks')='array' THEN
      shape_ok := jsonb_array_length(p_response->'blanks')=(length(a.prompt->>'text')-length(replace(a.prompt->>'text','___','')))/3
        AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p_response->'blanks') x WHERE jsonb_typeof(x)<>'string' OR length(x#>>'{}')>300);
    ELSIF a.type='order' AND p_response - 'order'='{}'::jsonb AND jsonb_typeof(p_response->'order')='array' THEN
      shape_ok := NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p_response->'order') x WHERE jsonb_typeof(x)<>'string' OR length(x#>>'{}')>300)
        AND (SELECT jsonb_agg(x ORDER BY x) FROM jsonb_array_elements(p_response->'order') x)
          IS NOT DISTINCT FROM (SELECT jsonb_agg(x ORDER BY x) FROM jsonb_array_elements(a.prompt->'tokens') x);
    ELSIF a.type='match' AND p_response - 'pairs'='{}'::jsonb AND jsonb_typeof(p_response->'pairs')='object' THEN
      shape_ok := (SELECT jsonb_agg(k ORDER BY k) FROM jsonb_object_keys(p_response->'pairs') k)
          IS NOT DISTINCT FROM (SELECT jsonb_agg(k ORDER BY k) FROM jsonb_array_elements_text(a.prompt->'lefts') k)
        AND (SELECT jsonb_agg(v ORDER BY v) FROM jsonb_each_text(p_response->'pairs') kv(k,v))
          IS NOT DISTINCT FROM (SELECT jsonb_agg(v ORDER BY v) FROM jsonb_array_elements_text(a.prompt->'rights') v)
        AND NOT EXISTS(SELECT 1 FROM jsonb_each(p_response->'pairs') kv WHERE jsonb_typeof(kv.value)<>'string' OR length(kv.value#>>'{}')>300);
    END IF;
    IF shape_ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'INVALID_REQUEST'; END IF;
  END IF;
  SELECT * INTO previous FROM public.journey_activity_results WHERE session_id=s.id AND activity_id=a.activity_id;
  IF FOUND THEN
    IF p_operation='reveal' THEN RETURN previous.result; END IF;
    IF previous.first_operation='reveal' THEN RAISE EXCEPTION 'ALREADY_REVEALED'; END IF;
    IF previous.response=p_response THEN RETURN previous.result; END IF;
    RAISE EXCEPTION 'ANSWER_CONFLICT';
  END IF;
  IF s.status<>'active' THEN RAISE EXCEPTION 'SESSION_FINISHED'; END IF;
  IF p_operation='answer' THEN
    IF jsonb_typeof(p_evaluation) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'INVALID_EVALUATION'; END IF;
    IF NOT (p_evaluation ?& ARRAY['correct','score','expected']) OR p_evaluation - ARRAY['correct','score','expected']<>'{}'::jsonb
       OR jsonb_typeof(p_evaluation->'correct') IS DISTINCT FROM 'boolean'
       OR jsonb_typeof(p_evaluation->'score') IS DISTINCT FROM 'number'
       OR jsonb_typeof(p_evaluation->'expected') IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'INVALID_EVALUATION'; END IF;
    IF (p_evaluation->>'score')::numeric NOT BETWEEN 0 AND 1
       OR (p_evaluation->>'correct')::boolean IS DISTINCT FROM ((p_evaluation->>'score')::numeric=1)
       OR p_evaluation->>'expected' IS DISTINCT FROM a.expected_display THEN RAISE EXCEPTION 'INVALID_EVALUATION'; END IF;
    g := jsonb_build_object('correct',p_evaluation->'correct','score',p_evaluation->'score','expected',a.expected_display);
  END IF;
  v_result := jsonb_build_object('activityId',a.activity_id,'operation',p_operation,
    'assisted',p_operation='reveal','grade',CASE WHEN p_operation='reveal' THEN 'null'::jsonb ELSE g END,
    'rationale',COALESCE(a.option_rationales->>(p_response->>'choice'),a.explanation));
  INSERT INTO public.journey_activity_results(session_id,revision_id,activity_id,first_operation,response,result,assisted)
    VALUES(s.id,s.revision_id,a.activity_id,p_operation,p_response,v_result,p_operation='reveal');
  RETURN v_result;
END $$;

CREATE FUNCTION public.journey_finish_v1(p_user uuid,p_session uuid,p_revision text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE s public.journey_sessions; r journey_private.revisions; expected_count integer;
  total_count integer; independent_count integer; correct_count integer; assisted_count integer; v_summary jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=p_user) OR
     EXISTS (SELECT 1 FROM public.profiles WHERE id=p_user AND role='banned') THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  SELECT * INTO s FROM public.journey_sessions WHERE id=p_session AND user_id=p_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'SESSION_UNAVAILABLE'; END IF;
  SELECT * INTO r FROM journey_private.revisions WHERE id=s.revision_id FOR SHARE;
  IF r.status IS DISTINCT FROM 'published' OR r.revision IS DISTINCT FROM p_revision OR r.key_version IS DISTINCT FROM s.key_version THEN
    RAISE EXCEPTION 'REVISION_MISMATCH'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.study_lessons WHERE slug=s.lesson_slug AND status='published') THEN RAISE EXCEPTION 'LESSON_UNAVAILABLE'; END IF;
  PERFORM activity_id FROM journey_private.activity_keys WHERE revision_id=s.revision_id ORDER BY activity_id FOR SHARE;
  IF s.status='finished' THEN RETURN s.summary; END IF;
  SELECT count(*) INTO expected_count FROM journey_private.activity_keys WHERE revision_id=s.revision_id;
  SELECT count(*),count(*) FILTER(WHERE NOT assisted),
    count(*) FILTER(WHERE NOT assisted AND result->'grade'->>'correct'='true'),count(*) FILTER(WHERE assisted)
    INTO total_count,independent_count,correct_count,assisted_count
    FROM public.journey_activity_results WHERE session_id=s.id AND revision_id=s.revision_id;
  IF expected_count<>3 OR total_count<>expected_count THEN RAISE EXCEPTION 'INCOMPLETE'; END IF;
  v_summary := jsonb_build_object('total',total_count,'independent',independent_count,'correct',correct_count,'assisted',assisted_count);
  UPDATE public.journey_sessions SET status='finished',finished_at=now(),summary=v_summary WHERE id=s.id;
  RETURN v_summary;
END $$;

-- Explicitly defeat Supabase owner defaults, including the PR #39 anon default ACL.
REVOKE ALL ON FUNCTION journey_private.immutable_revision(),journey_private.immutable_key()
  FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.journey_resume_v1(uuid,text,text),
  public.journey_private_revision_v1(uuid,uuid,text),
  public.journey_record_v1(uuid,uuid,text,text,text,text,jsonb,jsonb),
  public.journey_finish_v1(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.journey_resume_v1(uuid,text,text),
  public.journey_private_revision_v1(uuid,uuid,text),
  public.journey_record_v1(uuid,uuid,text,text,text,text,jsonb,jsonb),
  public.journey_finish_v1(uuid,uuid,text) TO service_role;
COMMIT;
