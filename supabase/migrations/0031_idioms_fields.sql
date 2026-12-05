-- Migration 0031: kolom kurasi untuk idiom (spek docs/v6/14-Isi-Idiom.md) + izin baca idiom kurasi.
-- Idempoten. Idiom kurasi = user_id IS NULL, ditulis hanya oleh service role (koordinator / alat MCP admin).
-- Idiom pribadi pengguna (user_id = auth.uid()) tetap seperti sebelumnya.
--
-- ROLLBACK:
--   DROP POLICY IF EXISTS "Anyone signed in can read curated idioms" ON idioms;
--   DROP INDEX IF EXISTS idioms_curated_lower_idiom_key;
--   ALTER TABLE idioms DROP COLUMN IF EXISTS meaning_id, DROP COLUMN IF EXISTS cefr_level, DROP COLUMN IF EXISTS level_basis,
--     DROP COLUMN IF EXISTS register, DROP COLUMN IF EXISTS sources, DROP COLUMN IF EXISTS status;

ALTER TABLE idioms ADD COLUMN IF NOT EXISTS meaning_id TEXT;
ALTER TABLE idioms ADD COLUMN IF NOT EXISTS cefr_level TEXT CHECK (cefr_level IS NULL OR cefr_level IN ('A1','A2','B1','B2','C1','C2'));
ALTER TABLE idioms ADD COLUMN IF NOT EXISTS level_basis TEXT CHECK (level_basis IS NULL OR level_basis IN ('EVP','perkiraan'));
ALTER TABLE idioms ADD COLUMN IF NOT EXISTS register TEXT CHECK (register IS NULL OR register IN ('informal','netral','formal'));
ALTER TABLE idioms ADD COLUMN IF NOT EXISTS sources JSONB NOT NULL DEFAULT '[]';
ALTER TABLE idioms ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','archived'));

CREATE UNIQUE INDEX IF NOT EXISTS idioms_curated_lower_idiom_key ON idioms (lower(idiom)) WHERE user_id IS NULL;

DROP POLICY IF EXISTS "Anyone signed in can read curated idioms" ON idioms;
CREATE POLICY "Anyone signed in can read curated idioms" ON idioms
  FOR SELECT TO authenticated
  USING (user_id IS NULL AND status = 'published');
