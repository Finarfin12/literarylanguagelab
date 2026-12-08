-- Isolated native PostgreSQL fixture reconstructed from canonical metadata.
-- NOT a full Supabase Auth/Storage service or a production schema dump.
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
END $$;
CREATE SCHEMA auth;
CREATE SCHEMA storage;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('request.jwt.claim.role',true),'') $$;
CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}');
CREATE TABLE public.profiles(
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,full_name text,avatar_url text,role text DEFAULT 'user',
  vocab_count integer DEFAULT 0,level text DEFAULT 'intermediate',
  created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now(),
  is_public boolean DEFAULT false,language_preference text DEFAULT 'id',
  notification_preference boolean DEFAULT true,last_login_at timestamptz,preferences jsonb,
  cefr_level text DEFAULT 'A1',learning_goal text,daily_minutes integer,onboarded_at timestamptz,
  skill_levels jsonb NOT NULL DEFAULT '{}',last_level_test_at timestamptz
);
CREATE TABLE public.texts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,
  content text NOT NULL DEFAULT 'fixture',is_public boolean DEFAULT true,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,status text NOT NULL DEFAULT 'published');
CREATE TABLE storage.buckets(id text PRIMARY KEY);
INSERT INTO storage.buckets VALUES ('Avatar'),('forum_images');
CREATE TABLE storage.objects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),bucket_id text REFERENCES storage.buckets(id),
  name text,owner uuid,owner_id text,metadata jsonb DEFAULT '{}',version text,
  archived_at timestamptz,is_versioned boolean NOT NULL DEFAULT false);
-- Live versioning indexes, read as metadata only; no assumption of a plain UNIQUE(bucket_id,name).
CREATE UNIQUE INDEX idx_objects_current_version ON storage.objects(bucket_id,name COLLATE "C") WHERE archived_at IS NULL;
CREATE UNIQUE INDEX idx_objects_null_version ON storage.objects(bucket_id,name COLLATE "C") WHERE NOT is_versioned;
CREATE UNIQUE INDEX objects_archived_order_uq ON storage.objects(bucket_id,name COLLATE "C",archived_at) WHERE archived_at IS NOT NULL;
CREATE UNIQUE INDEX objects_bucket_id_name_version_key ON storage.objects(bucket_id,name COLLATE "C",version) NULLS NOT DISTINCT;
GRANT USAGE ON SCHEMA public,auth,storage TO anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.texts TO anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON storage.objects,public.profiles TO anon,authenticated;
ALTER TABLE public.texts ENABLE ROW LEVEL SECURITY;
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING(id=auth.uid());
\ir ../../../supabase/migrations/0002_profiles_security.sql
CREATE POLICY "Admins manage texts" ON public.texts FOR ALL TO authenticated USING(is_admin()) WITH CHECK(is_admin());
CREATE POLICY "Everyone can view public texts" ON public.texts FOR SELECT USING(is_public=true);
CREATE POLICY "Owners read own texts" ON public.texts FOR SELECT TO authenticated USING(owner_id=auth.uid());
CREATE POLICY "Users can update own texts" ON public.texts FOR UPDATE USING(is_public=true) WITH CHECK(is_public=true);
CREATE POLICY "Users insert own private texts" ON public.texts FOR INSERT TO authenticated WITH CHECK(owner_id=auth.uid() AND is_public=false);
CREATE POLICY "Avatar Authenticated Upload" ON storage.objects FOR INSERT WITH CHECK(bucket_id='Avatar' AND auth.role()='authenticated');
CREATE POLICY "Avatar Authenticated Update" ON storage.objects FOR UPDATE USING(bucket_id='Avatar' AND auth.role()='authenticated');
CREATE POLICY "Avatar Public View" ON storage.objects FOR SELECT USING(bucket_id='Avatar');
CREATE POLICY "Forum Images Authenticated Upload" ON storage.objects FOR INSERT WITH CHECK(bucket_id='forum_images' AND auth.role()='authenticated');
CREATE POLICY "Forum Images Public View" ON storage.objects FOR SELECT USING(bucket_id='forum_images');
-- Existing broken function from the audit. Reproduction is expected to throw undefined_column.
CREATE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN
  INSERT INTO public.profiles(id,full_name,avatar_url,username,xp,streak,vocab_count)
    VALUES(NEW.id,NEW.raw_user_meta_data->>'full_name',NEW.raw_user_meta_data->>'avatar_url',split_part(NEW.email,'@',1),0,0,0);
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE FUNCTION public.p1_assert(ok boolean,label text) RETURNS void LANGUAGE plpgsql AS $$ BEGIN
  IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL %',label; END IF;
  RAISE NOTICE 'PASS %',label;
END $$;
CREATE FUNCTION public.p1_expect_denied(statement text,label text) RETURNS void LANGUAGE plpgsql AS $$ BEGIN
  BEGIN
    EXECUTE statement;
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS %',label; RETURN;
  END;
  RAISE EXCEPTION 'FAIL expected 42501: %',label;
END $$;
