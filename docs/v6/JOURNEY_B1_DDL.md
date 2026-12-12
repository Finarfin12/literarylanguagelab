# Journey B1 DDL/RPC proposal — review only

B1 implementation note: the original B0 proposal below is preserved for traceability. The complete executable implementation is `supabase/migrations/0040_lesson_journey_pilot.sql`; local execution instructions and the atomic-command adapter refinement are in `JOURNEY_B1_LOCAL.md`. Local tests do not authorize production installation. Do not execute these historical snippets as a migration.

This is an unapplied design draft for coordinator review, not a migration. No SQL below has been executed. Choose the next migration slot only after B0 review and checking the latest main. B0 production repositories remain disabled. PostgreSQL syntax, privileges and two-connection races must be verified in B1; a JavaScript memory queue does not prove them.

The three approved lesson revisions and all nine activity keys are new. They must never be duplicated into legacy published exercises. Existing exercise policies, historical progress and evidence are outside this change.

## Schema and privileges

```sql
BEGIN;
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
COMMIT;
```

The migration owner must own these objects and the security-definer functions. Verify actual default privileges for that owner in B1; defaults configured for another owner are not sufficient. Do not expose journey_private in PostgREST's exposed schemas. service_role's BYPASSRLS does not replace missing schema/table ACLs; give it only the reviewed public RPC EXECUTE grants.

## Immutability and publication

```sql
CREATE FUNCTION journey_private.immutable_revision() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF OLD.status<>'draft' AND (TG_OP='DELETE' OR
    (OLD.lesson_slug,OLD.revision,OLD.key_version,OLD.manifest)
      IS DISTINCT FROM (NEW.lesson_slug,NEW.revision,NEW.key_version,NEW.manifest)) THEN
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
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE parent uuid;
BEGIN
  parent := CASE WHEN TG_OP='DELETE' THEN OLD.revision_id ELSE NEW.revision_id END;
  IF EXISTS (SELECT 1 FROM journey_private.revisions WHERE id=parent AND status<>'draft') THEN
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
```

Publication is a reviewed admin-only seed operation, not an end-user RPC. In one transaction it validates exactly three activity IDs in the ordered manifest, types/shapes through the existing grader validator, all section anchors/coverage, expected_display through the same canonical answer/grader, and key_version as a SHA256 of the canonical reviewed revision artifact. The seed must reject a changed existing immutable version instead of overwriting it. Lock the draft revision before inserting keys or publishing; the immutability triggers are defence in depth, not a substitute for that lock. No automatic publication is part of B0/B1.

## Concrete service-only RPC contracts and transaction order

Implement the following signatures as SECURITY DEFINER, `SET search_path=pg_catalog`, with every relation schema-qualified. They accept the user ID obtained by requireUser, never a userId/score supplied by the browser. Each rechecks that auth.users contains that user and profiles does not mark them banned. Revoke default PUBLIC EXECUTE before granting service_role. Results are internal repository records: handlers must still apply the B0 whitelist projection, never serialize RPC rows or private catalog objects directly.

```sql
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
  RETURN jsonb_build_object('keyVersion',r.key_version,'activities',
    (SELECT jsonb_agg(to_jsonb(k) ORDER BY ordinal) FROM journey_private.activity_keys k WHERE revision_id=r.id));
END $$;
```

`journey_record_v1(p_user uuid,p_session uuid,p_revision text,p_key_version text,p_activity text,p_operation text,p_response jsonb,p_evaluation jsonb) RETURNS jsonb` must perform this complete transaction, in this order:

1. Validate actor as above; operation is answer/reveal only, byte cap8192 for the envelope and4000 for response. Lock owned session `SELECT ... WHERE id=p_session AND user_id=p_user FOR UPDATE`; foreign/missing is the same SESSION_UNAVAILABLE.
2. Lock revision `FOR SHARE`, then the permitted activity key `WHERE revision_id=s.revision_id AND activity_id=p_activity FOR SHARE`. Check lesson published, revision published/not retired, exact version and `p_key_version=s.key_version=r.key_version`. Unknown activity is404; mismatches409. Nothing is inferred from a client-supplied ID list.
3. For answer, validate exact response keys/type against the private prompt: mcq={choice:string in options}; cloze={blanks:string[] with the exact blank count}; order={order:string[] with the exact token multiset}; match={pairs:object with exact left keys and every right used once}. Every string<=300. Reject extra score/correct/userId/authority fields at HTTP and adapter boundaries. For reveal, response/evaluation must be SQL NULL.
4. Read existing `(session_id,activity_id)` result under the session lock. reveal after answer/reveal returns that stored result unchanged. An identical answer after answer returns it unchanged using JSONB structural equality (`stored.response = p_response`, object key order ignored, strings/array order preserved). A different answer returns ANSWER_CONFLICT409. Answer after reveal returns ALREADY_REVEALED409. These replays remain safe after finish. Never replace the first operation.
5. If no existing result, require status=active. The existing TypeScript grader runs only in the trusted server adapter against the private key returned by the private RPC, not in SQL and not in the browser. Require `p_evaluation` from that adapter to contain exactly correct:boolean, score:number0..1, expected:string; correct iff score=1, and expected equals `activity_keys.expected_display`. Bind that evaluation to the rechecked key_version. Never accept a browser evaluation. B1 must test private-read→retire/version-change→record and reject stale keys rather than retry with a different edition.
6. Build rationale inside the RPC from private option_rationales[response.choice] or explanation. Build the public result with a whitelist using jsonb_build_object. Reveal yields grade:null,assisted:true; answer yields the checked grade,assisted:false. The grade plus result INSERT and first-operation unique constraint are in the same transaction; any exception rolls everything back. Return the stored first result, never success on a failed insert.

The core write after those checks is concrete SQL, with `s`, `a` and `g` being the locked session/key/validated grade from steps1–5:

```sql
-- Inside journey_record_v1, after the checks above; NOT a separately callable statement.
v_result := jsonb_build_object('activityId',a.activity_id,'operation',p_operation,
  'assisted',p_operation='reveal','grade',CASE WHEN p_operation='reveal' THEN 'null'::jsonb ELSE g END,
  'rationale',COALESCE(a.option_rationales->>(p_response->>'choice'),a.explanation));
INSERT INTO public.journey_activity_results(session_id,revision_id,activity_id,first_operation,response,result,assisted)
  VALUES(s.id,s.revision_id,a.activity_id,p_operation,p_response,v_result,p_operation='reveal');
RETURN v_result;
```

`journey_finish_v1(p_user uuid,p_session uuid,p_revision text) RETURNS jsonb` validates actor and locks owned session, revision, then activity keys in activity_id order, with the same publication/version checks. If already finished, return stored summary. Otherwise require exactly one result for every key in that revision. Derive summary only from those results, update finished_at/status/summary once, and return it:

```sql
-- Core inside journey_finish_v1, after owned-session/revision locks and publication checks:
SELECT count(*) INTO expected_count FROM journey_private.activity_keys WHERE revision_id=s.revision_id;
SELECT count(*),count(*) FILTER(WHERE NOT assisted),
  count(*) FILTER(WHERE NOT assisted AND result->'grade'->>'correct'='true'),count(*) FILTER(WHERE assisted)
  INTO total_count,independent_count,correct_count,assisted_count
  FROM public.journey_activity_results WHERE session_id=s.id AND revision_id=s.revision_id;
IF expected_count<>3 OR total_count<>expected_count THEN RAISE EXCEPTION 'INCOMPLETE'; END IF;
v_summary := jsonb_build_object('total',total_count,'independent',independent_count,
  'correct',correct_count,'assisted',assisted_count);
UPDATE public.journey_sessions SET status='finished',finished_at=now(),summary=v_summary WHERE id=s.id;
RETURN v_summary;
```

Record/finish function bodies remain a review specification with the exact signature, validations, lock order, SQL writes and error behaviour above; they are deliberately not installed or numbered as migrations in B0. B1 must turn them into tested definitions, not copy incomplete core snippets as standalone RPCs.

```sql
REVOKE ALL ON FUNCTION public.journey_resume_v1(uuid,text,text),
  public.journey_private_revision_v1(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.journey_resume_v1(uuid,text,text),
  public.journey_private_revision_v1(uuid,uuid,text) TO service_role;
-- Apply the same revoke/grant to the exact record/finish signatures once their B1 bodies are complete.
```

Every private-read/record/finish body must repeat the actor check; no function relies only on a previous HTTP/RPC check. No function writes skill_evidence, grammar_progress/review/SRS, profiles/CEFR or lesson_progress. No migration changes any legacy exercises policy. Old weakness remains a separate issue.

## Repository implementation and B1 acceptance

The B0 `repository.transaction(callback)` contract requires a real transaction, not a sequence of independent Supabase HTTP requests. B1 must choose and test either a PostgreSQL connection held through BEGIN/COMMIT/ROLLBACK for the callback or a typed atomic-command adapter over the RPCs above. If the RPC adapter is chosen, refine the repository interface so start/resume returns the server-selected session UUID (including a race winner); do not return a locally generated loser UUID. Do not label an HTTP CRUD sequence as atomic.

Mandatory B1 evidence before rollout:

- Real PostgreSQL, two independent connections: same answer race=>1row/same result; different answers=>one409; both answer-first/reveal-first races; concurrent finish=>1transition; new connection/restarted adapter resumes persisted first result and finished summary. Deadlock/serialization retries remain bounded and replay the identical operation.
- Fault injection after INSERT/UPDATE but before COMMIT leaves0new rows/transitions; no successful HTTP response when commit fails. JSONB object-key permutations replay, changed string/array order conflicts as specified.
- anon/authenticated SELECT private keys denied; RPC EXECUTE denied; authenticated writes denied; owner-only public reads; foreign session404; privilege catalogue readback includes default grants, function owners/search_path, exposed schemas and ACLs. Test service-only private RPC never reaches API/HTML/static output/logs.
- Snapshot/fingerprint of evidence/review/SRS/CEFR/completion unchanged. No implicit new session on refresh, expired response or finished-session recovery. New practice is local and unrecorded until a separately specified restart operation exists.
- Versioned seed dry-run/snapshot: exact3lesson revisions/9new keys, no legacy exercise writes; read-only live status/CEFR check on the correct project before C. Retire published revisions for guarded rollback; never delete referenced history. Draft/unreferenced seed rows may only be removed by a reviewed hash/count guard.

Until these pass, durable transactions, Postgres privileges and multi-connection behaviour are NOT VERIFIED. The B0 memory tests and screenshots only demonstrate local contract/UI behaviour.
