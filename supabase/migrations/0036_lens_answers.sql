-- Written for review only. Apply separately after approval.
-- Cache jawaban AI lensa kata (docs/v6/26). Nomor 0034 dicadangkan OAuth, 0035 dipakai Teks sesuai level.
-- Hanya service role yang membaca/menulis: RLS aktif tanpa policy, hak tabel dicabut dari anon dan authenticated.
-- Kode tetap jalan tanpa tabel ini (cache dilewati).
CREATE TABLE IF NOT EXISTS public.lens_answers (
  cache_key text PRIMARY KEY,
  lens text NOT NULL,
  prompt_version text NOT NULL,
  result text NOT NULL CHECK (char_length(result) BETWEEN 1 AND 20000),
  brief text CHECK (brief IS NULL OR char_length(brief) <= 300),
  source text NOT NULL DEFAULT 'ai',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lens_answers_created ON public.lens_answers (created_at);
ALTER TABLE public.lens_answers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lens_answers FROM anon, authenticated;
-- Rollback: DROP TABLE public.lens_answers;
