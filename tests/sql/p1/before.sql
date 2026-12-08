DO $$ BEGIN
  BEGIN
    INSERT INTO auth.users(id,email) VALUES('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','p1-before@example.test');
    RAISE EXCEPTION 'Broken signup unexpectedly succeeded';
  EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'PASS reproduce AUTH01 missing xp/streak'; END;
END $$;
-- Trusted fixture setup, not a signup success claim.
ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_created;
INSERT INTO auth.users(id,email) VALUES
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','p1-a@example.test'),
('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','p1-b@example.test'),
('dddddddd-dddd-4ddd-8ddd-dddddddddddd','p1-admin@example.test');
INSERT INTO public.profiles(id,username,role) SELECT id,split_part(email,'@',1),CASE WHEN email='p1-admin@example.test' THEN 'admin' ELSE 'user' END FROM auth.users;
ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;
INSERT INTO public.texts(id,title,owner_id,is_public) VALUES
('10000000-0000-4000-8000-000000000001','p1-public-a','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true),
('10000000-0000-4000-8000-000000000002','p1-private-a','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false),
('10000000-0000-4000-8000-000000000003','p1-null-public',NULL,true),
('10000000-0000-4000-8000-000000000004','p1-null-private',NULL,false);
INSERT INTO storage.objects(bucket_id,name,owner_id) VALUES
('Avatar','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/10000000-0000-4000-8000-000000000001.png','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
('Avatar','avatars/legacy.png',NULL),
('Avatar','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/10000000-0000-4000-8000-000000000099.png',NULL);
BEGIN;
SET LOCAL ROLE anon;
UPDATE public.texts SET content='anonymous overwrite' WHERE is_public=true;
SELECT public.p1_assert((SELECT count(*)=2 FROM public.texts WHERE content='anonymous overwrite'),'reproduce SEC01 anon public UPDATE');
ROLLBACK;
BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
SET LOCAL request.jwt.claim.role='authenticated';
UPDATE storage.objects SET metadata='{"overwritten":true}' WHERE bucket_id='Avatar';
SELECT public.p1_assert((SELECT count(*)=3 FROM storage.objects WHERE metadata->>'overwritten'='true'),'reproduce SEC02 B overwrites A and legacy');
ROLLBACK;
