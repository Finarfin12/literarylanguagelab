-- R1a. Additive: the old app/result table keeps working until the new app is deployed.
-- Canonical secured results live ONLY in placement_sessions.result. Legacy
-- placement_test_results rows are not read, copied, or trusted by the new flow.
BEGIN;
CREATE TABLE IF NOT EXISTS public.placement_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 instrument_version text NOT NULL DEFAULT 'legacy-adaptive-v1-server',
 state jsonb NOT NULL DEFAULT '{"questions":[],"answers":[]}',
 version integer NOT NULL DEFAULT 0,
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','submitted','expired')),
 result jsonb,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now() + interval '60 minutes',
 submitted_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS placement_one_open ON public.placement_sessions(user_id) WHERE status='open';
CREATE INDEX IF NOT EXISTS placement_sessions_user_created ON public.placement_sessions(user_id,created_at DESC);
ALTER TABLE public.placement_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.placement_sessions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.placement_sessions TO service_role;
CREATE OR REPLACE FUNCTION public.placement_begin(p_user_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s public.placement_sessions; n integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 37));
 UPDATE public.placement_sessions SET status='expired' WHERE user_id=p_user_id AND status='open' AND expires_at<=now();
 SELECT * INTO s FROM public.placement_sessions WHERE user_id=p_user_id AND status='open';
 IF FOUND THEN RETURN to_jsonb(s); END IF;
 SELECT count(*) INTO n FROM public.placement_sessions WHERE user_id=p_user_id AND created_at>now()-interval '1 day';
 IF n>=3 THEN RAISE EXCEPTION 'placement_start_limit'; END IF;
 INSERT INTO public.placement_sessions(user_id) VALUES(p_user_id) RETURNING * INTO s;
 RETURN to_jsonb(s);
END $$;
CREATE OR REPLACE FUNCTION public.placement_write(p_user_id uuid,p_session_id uuid,p_version integer,p_state jsonb,p_result jsonb DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s public.placement_sessions; before_level text; next_level text;
BEGIN
 SELECT * INTO s FROM public.placement_sessions WHERE id=p_session_id AND user_id=p_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'placement_not_found'; END IF;
 -- A repeated submit returns the immutable saved result, with no repeated writes.
 IF s.status='submitted' AND p_result IS NOT NULL THEN RETURN to_jsonb(s); END IF;
 IF s.status<>'open' OR s.expires_at<=now() THEN RAISE EXCEPTION 'placement_expired'; END IF;
 IF s.version<>p_version THEN RAISE EXCEPTION 'placement_conflict'; END IF;
 IF p_result IS NULL THEN
  IF jsonb_typeof(p_state->'questions') IS DISTINCT FROM 'array' OR jsonb_typeof(p_state->'answers') IS DISTINCT FROM 'array' OR jsonb_array_length(p_state->'questions')>10 OR jsonb_array_length(p_state->'answers')>jsonb_array_length(p_state->'questions') THEN RAISE EXCEPTION 'placement_invalid_state'; END IF;
  UPDATE public.placement_sessions SET state=p_state,version=version+1 WHERE id=s.id RETURNING * INTO s;
 ELSE
  IF jsonb_array_length(s.state->'questions')<>10 OR jsonb_array_length(s.state->'answers')<>10 THEN RAISE EXCEPTION 'placement_incomplete'; END IF;
  next_level:=p_result->>'finalLevel';
  IF next_level IS NULL OR next_level NOT IN ('A1','A2','B1','B2','C1','C2') OR p_result->>'instrumentVersion' IS DISTINCT FROM s.instrument_version THEN RAISE EXCEPTION 'placement_invalid_result'; END IF;
  SELECT cefr_level INTO before_level FROM public.profiles WHERE id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'placement_profile_missing'; END IF;
  UPDATE public.profiles SET cefr_level=next_level,skill_levels='{}'::jsonb WHERE id=p_user_id;
  IF before_level IS DISTINCT FROM next_level THEN
   INSERT INTO public.level_history(user_id,from_level,to_level,source) VALUES(p_user_id,before_level,next_level,'placement');
  END IF;
  UPDATE public.placement_sessions SET result=p_result,status='submitted',submitted_at=now(),version=version+1 WHERE id=s.id RETURNING * INTO s;
 END IF;
 RETURN to_jsonb(s);
END $$;
REVOKE ALL ON FUNCTION public.placement_begin(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.placement_write(uuid,uuid,integer,jsonb,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.placement_begin(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.placement_write(uuid,uuid,integer,jsonb,jsonb) TO service_role;
COMMIT;
-- Rollback: deploy the prior app first; retain sessions/results for review.
-- REVOKE EXECUTE ON FUNCTION public.placement_begin(uuid) FROM service_role;
-- REVOKE EXECUTE ON FUNCTION public.placement_write(uuid,uuid,integer,jsonb,jsonb) FROM service_role;
-- Do not drop sessions or overwrite user profiles during rollback.
