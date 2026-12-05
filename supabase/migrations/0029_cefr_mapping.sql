-- Migration 0029: kaitan CEFR untuk Modul Belajar dan Kursus Dasar (v6 PR A2, spek docs/v6/10 dan 11).
-- Aman dijalankan ulang (IF NOT EXISTS). TIDAK mengubah isi pelajaran (body_md, objectives, summary_md, task, sources).
-- Kode tetap jalan sebelum migrasi ini: kolom/tabel yang belum ada (42703, 42P01, PGRST204, PGRST205) membuat blok CEFR tidak tampil.
-- Data diisi oleh scripts/apply-cefr-mapping.mts (dry-run bawaan, --apply untuk menulis) dari content/cefr/mapping.json.
--
-- ROLLBACK:
--   ALTER TABLE study_lessons DROP COLUMN IF EXISTS cefr_kind, DROP COLUMN IF EXISTS cefr_level, DROP COLUMN IF EXISTS cefr_label_path,
--     DROP COLUMN IF EXISTS cefr_ui, DROP COLUMN IF EXISTS cefr_descriptors, DROP COLUMN IF EXISTS cefr_related;
--   ALTER TABLE course_units DROP COLUMN IF EXISTS cefr_kind, DROP COLUMN IF EXISTS cefr_ref_level, DROP COLUMN IF EXISTS cefr_label_path,
--     DROP COLUMN IF EXISTS cefr_ui, DROP COLUMN IF EXISTS cefr_descriptors, DROP COLUMN IF EXISTS reviewed_at;
--   DROP TABLE IF EXISTS cefr_descriptors;

-- 1. Pelajaran Modul Belajar. cefr_kind: capaian (level + deskriptor yang dilatih), prasyarat (level bahasa Inggris yang
--    disarankan + skala terkait), tidak_berlaku (pelajaran bahasa Indonesia). cefr_level kosong untuk tidak_berlaku.
ALTER TABLE study_lessons ADD COLUMN IF NOT EXISTS cefr_kind TEXT CHECK (cefr_kind IN ('capaian', 'prasyarat', 'tidak_berlaku'));
ALTER TABLE study_lessons ADD COLUMN IF NOT EXISTS cefr_level TEXT;
ALTER TABLE study_lessons ADD COLUMN IF NOT EXISTS cefr_label_path TEXT;
ALTER TABLE study_lessons ADD COLUMN IF NOT EXISTS cefr_ui TEXT;
ALTER TABLE study_lessons ADD COLUMN IF NOT EXISTS cefr_descriptors JSONB NOT NULL DEFAULT '[]';  -- [{ id, skala, level, sublevel?, ringkasan, halaman, halaman_jenis }]
ALTER TABLE study_lessons ADD COLUMN IF NOT EXISTS cefr_related JSONB NOT NULL DEFAULT '[]';      -- [{ skala, sumber? }]

-- 2. Unit Kursus Dasar. course_units.cefr_level sudah ada dan berarti LEVEL KURSUS (A0/A1/A2) yang dipakai pengelompokan,
--    jadi rujukan CEFR unit memakai kolom terpisah cefr_ref_level (bunyi-huruf: level kursus A0, rujukan CEFR A1).
ALTER TABLE course_units ADD COLUMN IF NOT EXISTS cefr_kind TEXT CHECK (cefr_kind IN ('capaian', 'prasyarat', 'tidak_berlaku'));
ALTER TABLE course_units ADD COLUMN IF NOT EXISTS cefr_ref_level TEXT;
ALTER TABLE course_units ADD COLUMN IF NOT EXISTS cefr_label_path TEXT;
ALTER TABLE course_units ADD COLUMN IF NOT EXISTS cefr_ui TEXT;
ALTER TABLE course_units ADD COLUMN IF NOT EXISTS cefr_descriptors JSONB NOT NULL DEFAULT '[]';
ALTER TABLE course_units ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- 3. Bank deskriptor CEFR (CV 2020): rujukan baca-saja untuk semua pengguna. page = halaman TERCETAK (page_kind = 'cetak').
CREATE TABLE IF NOT EXISTS cefr_descriptors (
  id TEXT PRIMARY KEY,
  scale TEXT NOT NULL,
  level TEXT NOT NULL,
  sublevel TEXT,
  summary_id TEXT NOT NULL,
  page INT NOT NULL CHECK (page >= 1),
  page_kind TEXT NOT NULL DEFAULT 'cetak',
  source_url TEXT NOT NULL
);

ALTER TABLE cefr_descriptors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS cefr_descriptors_select ON cefr_descriptors;
CREATE POLICY cefr_descriptors_select ON cefr_descriptors FOR SELECT USING (true);
-- Tanpa policy insert/update/delete: hanya service role (skrip seed) yang bisa menulis.
