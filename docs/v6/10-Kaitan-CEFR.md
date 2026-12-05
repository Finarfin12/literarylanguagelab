# 10 Spek: Kaitkan semua materi ke CEFR (Fase C-CEFR)

Tanggal 5 Des 2026. Lanjutan `09-Audit-Konten.md`.

## PRD
**Keputusan pemilik (5 Des):** isi Modul Belajar **tidak ditulis ulang**: isinya berasal dari modul kuliah pemilik. Yang dikerjakan: **kaitkan semua materi ke standar CEFR, langsung semua** (150 pelajaran Modul Belajar + 12 unit Kursus Dasar).

**Mengganti keputusan lama:** PR A menulis "Nama tahap saja, tanpa klaim level" di Peta Belajar. Setelah fase ini, tiap tahap dan pelajaran menampilkan rujukan CEFR.

**Acuan utama:** *Common European Framework of Reference for Languages: Companion Volume* (Council of Europe, 2020), terbuka di coe.int. Bagian yang dipakai:
- Skala bahasa umum (reception, production, interaction) untuk Kursus Dasar dan tahap Fondasi–Transisi.
- **Skala mediasi** (mis. *Translating a written text*, *Processing text*, *Explaining data*, *Mediating communication*, *Analysis and criticism of creative texts*) untuk Pendalaman–Lanjut (penerjemahan, merangkum, analisis sastra). Skala ini memang ada di CV 2020, jadi mata pelajaran penerjemahan dan kritik sastra bisa dikaitkan tanpa memaksa.
- Kosakata Kursus Dasar dicek levelnya di *English Vocabulary Profile* (Cambridge) atau *Oxford 3000*; topik grammar ke *English Grammar Profile*.

**Kejujuran klaim:** teks UI "Mengacu CEFR B1", bukan "bersertifikat/setara CEFR". Deskriptor dikutip singkat (≤ 25 kata) atau diparafrasakan, dengan sumber CV 2020 + nama skala.

### Dua jenis kaitan (revisi 5 Des, setelah catatan Terriya)
CEFR CV 2020 menyatakan skala *Translating a written text* **tidak** dimaksudkan menggambarkan kegiatan penerjemah profesional. Karena itu kaitan dibedakan:

| Kelompok | Isi | Jenis kaitan | Tampil di UI |
|---|---|---|---|
| Kursus Dasar (12 unit) + Fondasi (5) + Transisi bagian keterampilan bahasa Inggris (Kalimat panjang, Membaca kritis, Menulis esai, Pengantar sastra, Analisis sastra, Lintas budaya, Variasi bahasa) | Keterampilan berbahasa Inggris | **Capaian**: level + 1–3 deskriptor yang dilatih pelajaran | "Mengacu CEFR B1 · Setelah ini kamu bisa …" |
| Dasar penerjemahan, Struktur Inggris vs Indonesia, seluruh Pendalaman & Lanjut | Ilmu penerjemahan, linguistik, teori, bahasa Indonesia | **Prasyarat**: level bahasa Inggris minimal yang disarankan untuk mengikuti pelajaran; deskriptor mediasi boleh dicantumkan sebagai *terkait*, bukan capaian | "Disarankan mulai dari level B2" (+ "Terkait: Processing text, B2") |
| Pelajaran tentang bahasa Indonesia saja (mis. Morfologi & sintaksis BI, BI untuk penerjemah) | Bukan kemampuan bahasa Inggris | **Tidak diukur CEFR bahasa Inggris** + prasyarat bila perlu | "Pelajaran bahasa Indonesia, tidak diukur dengan CEFR bahasa Inggris" |

Data per pelajaran: `jenis: "capaian" | "prasyarat" | "tidak_berlaku"`.

### Kriteria terima
| ID | Kriteria |
|---|---|
| C1 | 150/150 pelajaran punya `jenis`. **capaian**: level (A1–C2, boleh rentang) + 1–3 deskriptor `{id, skala, level, sublevel?, ringkasan, halaman, halaman_jenis}` dengan `id` stabil per baris sumber. **prasyarat**: level saran + `terkait[]` opsional (nama skala saja, tanpa klaim deskriptor). **tidak_berlaku**: level kosong. Teks UI capaian memakai "Berlatih …" bila pelajaran hanya melatih sebagian deskriptor (revisi QA CF3) |
| C2 | Tiap deskriptor bisa dicek: nama skala & halaman CV 2020 benar (diverifikasi pemeriksa, bukan hanya penulis) |
| C3 | 12/12 unit Kursus Dasar: level unit + 1–2 deskriptor; daftar kata unit dicek level EVP/Oxford 3000, kata yang di atas level unit ditandai (tidak dihapus otomatis) |
| C4 | Ringkasan per mata pelajaran (30) dan per tahap (4): rentang level hasil pemetaan |
| C5 | Halaman pelajaran menampilkan blok "Mengacu CEFR B1" + deskriptor "Setelah pelajaran ini kamu bisa…" + sumber kecil; Peta Belajar menampilkan rentang level per tahap/mata pelajaran |
| C6 | "Terakhir diperiksa: <tanggal> · Tim LLL" di setiap pelajaran (`reviewed_at`) |
| C7 | Isi `body_md`, `objectives`, `summary_md`, `task` **tidak berubah** |
| C8 | Pemetaan yang ragu ditandai `perlu_tinjau: true` + alasan; daftar ini dilaporkan ke pemilik |

## Arsitektur
- **Data pemetaan**: `content/cefr/mapping.json` di repo (sumber kebenaran, bisa ditinjau di PR) → `{ lessons: { <slug>: { level, descriptors[], perlu_tinjau, catatan } }, units: { <slug>: {...}, vocab_flags: [...] }, subjects: {...} }`.
- **Kolom yang sudah ada (dicek 5 Des):** `study_lessons(sources jsonb, reviewed_at, reviewed_by)`, `study_subjects(sources, outcomes)`, `course_units(cefr_level)`. `sources` berisi tautan Wikipedia; **jangan dihapus**. CEFR CV 2020 ditambahkan sebagai entri sumber baru `{url, title, status:"ok", kind:"standar"}`.
- **Migrasi 0029** (idempoten, RLS tetap): `study_lessons` tambah `cefr_level text`, `cefr_descriptors jsonb default '[]'`; `course_units` tambah `cefr_descriptors jsonb default '[]'`, `reviewed_at timestamptz`. Kode tahan bila kolom belum ada (42703/PGRST204).
- **Slug pelajaran** ada di frontmatter `content/modules/<subject>/<NN>-*.md` (dibaca `scripts/import-modules.mjs`); daftar slug DB ada di `konten-sumber/slug-db.txt`.
- **Seed**: skrip `scripts/apply-cefr-mapping.mts` membaca mapping.json → UPDATE per slug (hanya kolom baru). Dijalankan koordinator ke produksi setelah review.
- **UI**: komponen `CefrBadge` + `CefrDescriptors` di halaman pelajaran & unit; rentang di Peta Belajar (`lib/learning-path.ts` membaca level); teks "Nama tahap saja, tanpa klaim level" diganti.

## Implementation plan
| Langkah | Isi | Pelaksana |
|---|---|---|
| CF1 | Bank deskriptor dari CV 2020 (skala, level, halaman, ringkasan ≤ 25 kata) yang relevan untuk 30 mata pelajaran | Terriya |
| CF2 | Pemetaan 150 pelajaran + 12 unit (baca tujuan & isi tiap pelajaran dari DB/ekspor) + cek kosakata EVP/Oxford → `mapping.json` + laporan `perlu_tinjau` | Terriya |
| CF3 | Pemeriksaan sampel ≥ 30 pelajaran (semua tahap) + semua `perlu_tinjau`: level masuk akal, halaman benar | Astraiya |
| CF4 | Migrasi 0029, skrip seed, UI C5–C6, tes; PR terpisah setelah PR #3 di-merge | Sonnettia |
| CF5 | Pasang migrasi + seed ke produksi, cek 150/150 terisi | Koordinator |

## Test plan
- Validasi skema `mapping.json`: 150 slug pelajaran + 12 unit cocok dengan DB, level valid, tiap deskriptor punya skala & halaman.
- Unit: `learning-path` menghitung rentang tahap; komponen tampil kosong dengan aman bila kolom belum ada.
- SQL setelah seed: `count(*) where cefr_level is null` = 0; `body_md` hash sebelum = sesudah (C7).
- Screenshot pelajaran & Peta 375/1280 terang/gelap → `hasil/CF-*.png`.
