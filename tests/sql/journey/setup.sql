-- Disposable localhost-only prerequisites, not a reconstruction of the full production schema.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY, email text NOT NULL);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
  $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
CREATE TABLE public.profiles(id uuid PRIMARY KEY REFERENCES auth.users(id),role text NOT NULL DEFAULT 'learner',cefr_level text NOT NULL DEFAULT 'A2');
CREATE TABLE public.study_lessons(slug text PRIMARY KEY,status text NOT NULL,cefr_level text NOT NULL DEFAULT 'A2');
CREATE TABLE public.exercises(id integer PRIMARY KEY,payload jsonb NOT NULL);
CREATE TABLE public.skill_evidence(id integer PRIMARY KEY,payload jsonb NOT NULL);
CREATE TABLE public.grammar_review(id integer PRIMARY KEY,payload jsonb NOT NULL);
CREATE TABLE public.lesson_progress(id integer PRIMARY KEY,payload jsonb NOT NULL);
INSERT INTO public.exercises VALUES(1,'{"sentinel":"legacy-exercises"}');
INSERT INTO public.skill_evidence VALUES(1,'{"sentinel":"legacy-evidence"}');
INSERT INTO public.grammar_review VALUES(1,'{"sentinel":"legacy-review-SRS"}');
INSERT INTO public.lesson_progress VALUES(1,'{"sentinel":"legacy-completion"}');
GRANT USAGE ON SCHEMA public,auth TO anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
-- Deliberately reproduce Supabase's risky function defaults for the actual migration owner.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon,authenticated,service_role;
