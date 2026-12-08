-- Dedicated p1_fixture* database only. Marker-qualified fixture deletion, never production.
DO $$ BEGIN
  IF current_database() NOT LIKE 'p1_fixture%' THEN RAISE EXCEPTION 'Not a dedicated P1 fixture database'; END IF;
END $$;
DELETE FROM storage.objects WHERE bucket_id='Avatar' AND (name LIKE 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/%' OR name='avatars/legacy.png');
DELETE FROM public.texts WHERE title LIKE 'p1-%';
DELETE FROM auth.users WHERE email LIKE 'p1-%@example.test' OR email LIKE 'p1-%@other.invalid';
SELECT (SELECT count(*) FROM auth.users) AS auth_users,
 (SELECT count(*) FROM public.profiles) AS profiles,
 (SELECT count(*) FROM public.profiles WHERE role='admin') AS admin_profiles,
 (SELECT count(*) FROM storage.objects) AS storage_objects,
 (SELECT count(*) FROM public.texts) AS texts;
SELECT public.p1_assert((SELECT count(*)=0 FROM auth.users) AND (SELECT count(*)=0 FROM public.profiles)
 AND (SELECT count(*)=0 FROM storage.objects) AND (SELECT count(*)=0 FROM public.texts),'cleanup SQL readback all fixture data zero');
SELECT to_regclass('auth.sessions') IS NULL AS auth_service_sessions_not_installed,
 to_regclass('auth.refresh_tokens') IS NULL AS auth_refresh_not_installed;
