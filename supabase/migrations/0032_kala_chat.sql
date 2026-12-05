-- Written for review only. Apply separately after approval.
CREATE TABLE IF NOT EXISTS public.kala_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 70),
  context jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kala_chats_user_updated ON public.kala_chats(user_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS public.kala_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES public.kala_chats(id) ON DELETE CASCADE,
  ordinal bigint GENERATED ALWAYS AS IDENTITY,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 8000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kala_messages_chat_order ON public.kala_messages(chat_id, ordinal);
ALTER TABLE public.kala_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kala_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS kala_chats_owner ON public.kala_chats;
CREATE POLICY kala_chats_owner ON public.kala_chats FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS kala_messages_owner ON public.kala_messages;
CREATE POLICY kala_messages_owner ON public.kala_messages FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.kala_chats c WHERE c.id = chat_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.kala_chats c WHERE c.id = chat_id AND c.user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kala_chats, public.kala_messages TO authenticated;
INSERT INTO public.ai_feature_routes (feature_key, model_id, fallback_model_id)
SELECT 'kala-chat', model_id, fallback_model_id FROM public.ai_feature_routes WHERE feature_key = 'liter-ai'
ON CONFLICT (feature_key) DO NOTHING;
-- Rollback: DROP TABLE public.kala_messages; DROP TABLE public.kala_chats;
-- DELETE FROM public.ai_feature_routes WHERE feature_key = 'kala-chat';
