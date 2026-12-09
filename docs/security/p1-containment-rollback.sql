-- Safe operational rollback: contain writes; NEVER restore vulnerable policies or xp/streak trigger.
BEGIN;
SET LOCAL lock_timeout='5s';
LOCK TABLE public.texts, storage.objects IN SHARE ROW EXCLUSIVE MODE;
DO $$ BEGIN
  IF to_regprocedure('public.p1_text_owner_immutable()') IS NULL
    OR to_regprocedure('public.p1_owns_avatar(text,text)') IS NULL THEN
    RAISE EXCEPTION 'P1 patch not installed: inspect state instead of running rollback';
  END IF;
END $$;
CREATE POLICY "P1 containment texts update" ON public.texts AS RESTRICTIVE FOR UPDATE TO PUBLIC
  USING (false) WITH CHECK (false);
CREATE POLICY "P1 containment Avatar insert" ON storage.objects AS RESTRICTIVE FOR INSERT TO PUBLIC
  WITH CHECK (bucket_id IS DISTINCT FROM 'Avatar');
CREATE POLICY "P1 containment Avatar update" ON storage.objects AS RESTRICTIVE FOR UPDATE TO PUBLIC
  USING (bucket_id IS DISTINCT FROM 'Avatar') WITH CHECK (bucket_id IS DISTINCT FROM 'Avatar');
CREATE POLICY "P1 containment Avatar delete" ON storage.objects AS RESTRICTIVE FOR DELETE TO PUBLIC
  USING (bucket_id IS DISTINCT FROM 'Avatar');
-- Retain public reads, owner immutability, role guard and the corrected signup trigger.
-- This disables admin text UPDATE too. Service roles bypass RLS and are trusted maintenance only.
COMMIT;
