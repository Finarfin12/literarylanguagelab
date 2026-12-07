-- Additive rollout: install before the new application. 0037 RPCs retain their semantics.
BEGIN;
CREATE OR REPLACE FUNCTION public.placement_submit_advisory_v1(p_user_id uuid,p_session_id uuid,p_version integer,p_result jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s public.placement_sessions;
BEGIN
 SELECT * INTO s FROM public.placement_sessions WHERE id=p_session_id AND user_id=p_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'placement_not_found'; END IF;
 -- Historical and new submitted sessions are immutable: never reapply their level.
 IF s.status='submitted' THEN RETURN to_jsonb(s); END IF;
 IF s.status<>'open' OR s.expires_at<=now() THEN RAISE EXCEPTION 'placement_expired'; END IF;
 IF s.version<>p_version THEN RAISE EXCEPTION 'placement_conflict'; END IF;
 IF jsonb_array_length(s.state->'questions') IS DISTINCT FROM 10 OR jsonb_array_length(s.state->'answers') IS DISTINCT FROM 10 THEN RAISE EXCEPTION 'placement_incomplete'; END IF;
 IF p_result->>'finalLevel' IS NULL OR p_result->>'finalLevel' NOT IN ('A1','A2','B1','B2','C1','C2')
  OR p_result->>'instrumentVersion' IS DISTINCT FROM s.instrument_version
  OR p_result->>'resultVersion' IS DISTINCT FROM 'placement-advisory-v1'
  OR p_result->'estimated' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'placement_invalid_result'; END IF;
 UPDATE public.placement_sessions SET result=p_result,status='submitted',submitted_at=now(),version=version+1 WHERE id=s.id RETURNING * INTO s;
 RETURN to_jsonb(s);
END $$;
-- The existing explicit manual action, with profile reset/history in one transaction.
CREATE OR REPLACE FUNCTION public.placement_choose_level_v1(p_user_id uuid,p_level text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE before_level text;
BEGIN
 IF p_level IS NULL OR p_level NOT IN ('A1','A2','B1','B2','C1','C2') THEN RAISE EXCEPTION 'placement_invalid_level'; END IF;
 SELECT cefr_level INTO before_level FROM public.profiles WHERE id=p_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'placement_profile_missing'; END IF;
 UPDATE public.profiles SET cefr_level=p_level,skill_levels='{}'::jsonb WHERE id=p_user_id;
 IF before_level IS DISTINCT FROM p_level THEN
  INSERT INTO public.level_history(user_id,from_level,to_level,source) VALUES(p_user_id,before_level,p_level,'manual');
 END IF;
 RETURN jsonb_build_object('level',p_level);
END $$;
REVOKE ALL ON FUNCTION public.placement_submit_advisory_v1(uuid,uuid,integer,jsonb) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.placement_choose_level_v1(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.placement_submit_advisory_v1(uuid,uuid,integer,jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.placement_choose_level_v1(uuid,text) TO service_role;
COMMIT;
-- Rollback application first; retain these functions and historical session results.
-- Old placement_write is intentionally unchanged. Retiring it is a separate rollout decision.
