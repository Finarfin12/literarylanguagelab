-- P1 only. REVIEW CANDIDATE: never apply automatically to production.
-- Prerequisites/containment rollback: docs/security/P1.md.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
LOCK TABLE public.texts, public.profiles, storage.objects IN SHARE ROW EXCLUSIVE MODE;

-- Abort before mutations on schema/policy drift. Snapshot: 2026-12-08 canonical audit.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
    AND table_name='texts' AND column_name='owner_id' AND data_type='uuid' AND is_nullable='YES')
    OR NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.texts'::regclass
      AND contype='f' AND confrelid='public.profiles'::regclass AND confdeltype='n'
      AND pg_get_constraintdef(oid) LIKE 'FOREIGN KEY (owner_id)%') THEN
    RAISE EXCEPTION 'P1 prerequisite: nullable texts.owner_id FK ON DELETE SET NULL required';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
    AND table_name='profiles' AND column_name IN ('xp','streak'))
    OR NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.profiles'::regclass
      AND contype='u' AND pg_get_constraintdef(oid)='UNIQUE (username)')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='storage'
      AND table_name='objects' AND column_name='owner_id' AND data_type='text') THEN
    RAISE EXCEPTION 'P1 prerequisite: current profiles/username/storage schema required';
  END IF;
  IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles'
    AND ((column_name='id' AND data_type='uuid') OR
      (column_name IN ('username','full_name','avatar_url','role') AND data_type='text') OR
      (column_name='vocab_count' AND data_type='integer'))) <> 6 THEN
    RAISE EXCEPTION 'P1 prerequisite: signup profile columns/types drifted';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='auth.users'::regclass
    AND tgfoid='public.handle_new_user()'::regprocedure AND tgenabled='O' AND NOT tgisinternal)
    OR NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.profiles'::regclass
      AND tgfoid='public.protect_profile_role()'::regprocedure AND tgenabled='O' AND NOT tgisinternal)
    OR NOT EXISTS (SELECT 1 FROM pg_class WHERE oid='public.texts'::regclass AND relrowsecurity)
    OR NOT EXISTS (SELECT 1 FROM pg_class WHERE oid='storage.objects'::regclass AND relrowsecurity) THEN
    RAISE EXCEPTION 'P1 prerequisite: active role/signup triggers and RLS required';
  END IF;
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='texts') <> 5
    OR EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='texts' AND permissive <> 'PERMISSIVE')
    OR EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='texts'
      AND NOT (
        (policyname='Admins manage texts' AND cmd='ALL' AND roles='{authenticated}'::name[] AND qual='is_admin()' AND with_check='is_admin()') OR
        (policyname='Everyone can view public texts' AND cmd='SELECT' AND roles='{public}'::name[] AND qual='(is_public = true)' AND with_check IS NULL) OR
        (policyname='Owners read own texts' AND cmd='SELECT' AND roles='{authenticated}'::name[] AND qual='(owner_id = auth.uid())' AND with_check IS NULL) OR
        (policyname='Users can update own texts' AND cmd='UPDATE' AND roles='{public}'::name[] AND qual='(is_public = true)' AND with_check='(is_public = true)') OR
        (policyname='Users insert own private texts' AND cmd='INSERT' AND roles='{authenticated}'::name[] AND qual IS NULL AND with_check='((owner_id = auth.uid()) AND (is_public = false))')
      )) THEN RAISE EXCEPTION 'P1 texts policy drift: review all OR policies before applying'; END IF;
  -- No unknown storage write/ALL policy may silently OR with the new ownership rules.
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND cmd <> 'SELECT') <> 3
    OR EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND cmd <> 'SELECT' AND permissive <> 'PERMISSIVE')
    OR EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND cmd <> 'SELECT'
      AND NOT (
        (policyname='Avatar Authenticated Upload' AND cmd='INSERT' AND roles='{public}'::name[] AND qual IS NULL AND with_check=$q$((bucket_id = 'Avatar'::text) AND (auth.role() = 'authenticated'::text))$q$) OR
        (policyname='Avatar Authenticated Update' AND cmd='UPDATE' AND roles='{public}'::name[] AND qual=$q$((bucket_id = 'Avatar'::text) AND (auth.role() = 'authenticated'::text))$q$ AND with_check IS NULL) OR
        (policyname='Forum Images Authenticated Upload' AND cmd='INSERT' AND roles='{public}'::name[] AND qual IS NULL AND with_check=$q$((bucket_id = 'forum_images'::text) AND (auth.role() = 'authenticated'::text))$q$)
      )) THEN RAISE EXCEPTION 'P1 storage write policy drift: review before applying'; END IF;
END;
$$;

DROP POLICY "Users can update own texts" ON public.texts;
-- Revoke both table and column UPDATE ACLs, including any inherited PUBLIC grant.
REVOKE UPDATE ON public.texts FROM anon, PUBLIC;
DO $$ DECLARE columns_sql text; BEGIN
  SELECT string_agg(quote_ident(attname), ',') INTO columns_sql
    FROM pg_attribute WHERE attrelid='public.texts'::regclass AND attnum>0 AND NOT attisdropped;
  EXECUTE 'REVOKE UPDATE ('||columns_sql||') ON public.texts FROM anon, PUBLIC';
  IF has_table_privilege('anon','public.texts','UPDATE')
    OR has_any_column_privilege('anon','public.texts','UPDATE') THEN
    RAISE EXCEPTION 'P1 anon still inherits UPDATE: review role membership';
  END IF;
END $$;
CREATE POLICY "Owners update own texts" ON public.texts FOR UPDATE TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "P1 texts update boundary" ON public.texts AS RESTRICTIVE FOR UPDATE TO PUBLIC
  USING (auth.uid() IS NOT NULL AND (owner_id=auth.uid() OR public.is_admin()))
  WITH CHECK (auth.uid() IS NOT NULL AND (owner_id=auth.uid() OR public.is_admin()));
-- DELETE and public SELECT stay exactly as audited. NULL rows remain admin-only for writes.
CREATE FUNCTION public.p1_text_owner_immutable() RETURNS trigger LANGUAGE plpgsql
  SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    -- Preserve the existing FK ON DELETE SET NULL, including account deletion.
    IF NOT (pg_trigger_depth() > 1 AND NEW.owner_id IS NULL
      AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=OLD.owner_id)
      AND (to_jsonb(NEW)-'owner_id') IS NOT DISTINCT FROM (to_jsonb(OLD)-'owner_id')) THEN
      RAISE EXCEPTION 'Text ownership is immutable' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.p1_text_owner_immutable() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER p1_text_owner_immutable BEFORE UPDATE ON public.texts
  FOR EACH ROW EXECUTE FUNCTION public.p1_text_owner_immutable();

-- owner_id is set by Storage from JWT sub. Legacy paths and missing owners fail closed.
CREATE FUNCTION public.p1_owns_avatar(object_name text, object_owner text) RETURNS boolean
  LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
  SELECT auth.uid() IS NOT NULL AND object_owner = auth.uid()::text
    AND split_part(object_name,'/',1) = auth.uid()::text
    AND object_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\.[a-z0-9]{1,10})?$'
$$;
REVOKE ALL ON FUNCTION public.p1_owns_avatar(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.p1_owns_avatar(text,text) TO authenticated;
DROP POLICY "Avatar Authenticated Upload" ON storage.objects;
DROP POLICY "Avatar Authenticated Update" ON storage.objects;
CREATE POLICY "Avatar owner insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='Avatar' AND public.p1_owns_avatar(name,owner_id));
CREATE POLICY "Avatar owner update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id='Avatar' AND public.p1_owns_avatar(name,owner_id))
  WITH CHECK (bucket_id='Avatar' AND public.p1_owns_avatar(name,owner_id));
CREATE POLICY "Avatar owner delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id='Avatar' AND public.p1_owns_avatar(name,owner_id));
-- Restrictive guards prevent an unrelated permissive OR policy from reopening Avatar.
-- Other buckets retain their existing policies and behavior.
CREATE POLICY "P1 Avatar insert boundary" ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (bucket_id IS DISTINCT FROM 'Avatar' OR public.p1_owns_avatar(name,owner_id));
CREATE POLICY "P1 Avatar update boundary" ON storage.objects AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (bucket_id IS DISTINCT FROM 'Avatar' OR public.p1_owns_avatar(name,owner_id))
  WITH CHECK (bucket_id IS DISTINCT FROM 'Avatar' OR public.p1_owns_avatar(name,owner_id));
CREATE POLICY "P1 Avatar delete boundary" ON storage.objects AS RESTRICTIVE FOR DELETE TO authenticated
  USING (bucket_id IS DISTINCT FROM 'Avatar' OR public.p1_owns_avatar(name,owner_id));

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql
  SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  base_name text;
  candidate text;
  attempt integer := 0;
BEGIN
  -- Never accept role/username/id/counters from user-editable metadata.
  base_name := left(regexp_replace(lower(split_part(coalesce(NEW.email,''),'@',1)), '[^a-z0-9_]', '', 'g'),24);
  IF base_name='' THEN base_name := 'user'; END IF;
  LOOP
    candidate := CASE WHEN attempt=0 THEN base_name
      ELSE base_name||'_'||replace(NEW.id::text,'-','')||CASE WHEN attempt=1 THEN '' ELSE '_'||attempt::text END END;
    BEGIN
      INSERT INTO public.profiles(id,username,full_name,avatar_url,role,vocab_count)
      VALUES (NEW.id,candidate,left(NEW.raw_user_meta_data->>'full_name',120),
        left(NEW.raw_user_meta_data->>'avatar_url',2048),'user',0)
      ON CONFLICT (id) DO NOTHING;
      RETURN NEW;
    EXCEPTION WHEN unique_violation THEN
      -- Retry username races, but never hide a different unique-constraint failure.
      IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE username=candidate) THEN RAISE; END IF;
      attempt := attempt+1;
      IF attempt>10 THEN RAISE EXCEPTION 'Unable to allocate profile username' USING ERRCODE='23505'; END IF;
    END;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
COMMIT;
