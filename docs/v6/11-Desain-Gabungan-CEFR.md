# 11 Spek: Desain "Buku cerita + Perpustakaan hangat" dan tampilan CEFR (PR A2)

Tanggal 5 Des 2026. Branch baru `v6/a2-tampilan` dari `main` (setelah PR #3 di-merge, commit 62dabfe). Satu PR, versi 0.3.0.

## PRD
**Masalah:** setelah audit anti-slop, tampilan rapi tetapi datar. Pemilik memilih gabungan arah A (Buku cerita) dan B (Perpustakaan hangat) dari gambaran `arah-visual/gabungan-*.png`. Pemetaan CEFR (spek 10) sudah final di `cefr/mapping.json` dan perlu ditampilkan.

**Acuan visual (wajib dibuka):** `arah-visual/gabungan.html` (+ `gabungan-hp.png`, `gabungan-desktop-beranda.png`, `gabungan-desktop-peta.png`). Itu gambaran, bukan kode untuk disalin: bangun dengan token & komponen repo (`docs/v4/DESIGN.md`).
**Tetap berlaku:** antislop (audit-001/A7: tanpa label kapital renggang, tanpa ✨, panah hanya di jalur/tautan bermakna), teks Indonesia "kamu", tanpa em dash, tanpa "opsional/default", AA kontras di terang & gelap, `prefers-reduced-motion`, area baca tanpa dekorasi/animasi, tidak menghapus fitur. Design Read: **ENERGY 2 / RHYTHM 2 / MOTION 1**.

### Kriteria terima: desain (D)
| ID | Kriteria |
|---|---|
| D1 | **Latar kertas**: tekstur titik halus (CSS, tanpa gambar) di `body` layar non-baca; versi gelap setara. Tidak di area baca/pembaca |
| D2 | **Beranda**: pita hijau muda (`--brand-tint`) bertepi gelombang SVG + Kala menyapa besar; sapaan serif besar dengan nama miring hijau ("Halo lagi, *Rani.*"), tanggal kecil di atas; kartu "Bab berikutnya" bergaris tinta 2 px (satu-satunya kartu bergaris tebal = fokus); jalur berliku level berjalan (maks 4 titik: 2 sebelum, sekarang, 1 sesudah; selesai hijau, sekarang kuning + "kamu di sini", Kala membaca); kartu "N kata waktunya diulang"; desktop: "Rak bacaan" (buku terakhir dibaca, halaman, Lanjut baca) bila ada data |
| D3 | **Peta Belajar**: judul serif besar + garis ganda; **rak buku** "Kursus dasar" (A0/A1/A2) dan "Modul belajar" (4 tahap): satu punggung buku per level/tahap, tinggi bervariasi, progres "2/6" di punggung, level berjalan berbingkai kuning; ketuk buku → panel level/tahap itu (kartu bergaris tinta) berisi progres %, jalur berliku daftar modul/pelajaran, tombol "Lanjutkan …". HP: rak di atas, panel di bawah; desktop: rak kiri, panel kanan. Daftar lama tetap tersedia (tautan "Lihat sebagai daftar") untuk aksesibilitas |
| D4 | Punggung buku & teksnya lolos AA (warna gelap cukup untuk teks putih, atau teks gelap di warna terang); warna per level/tahap dicatat sebagai token |
| D5 | **Sidebar desktop lengkap** seperti PR #3 (Beranda, Belajar, Baca, Kata, bagian Alat: Terjemahkan, Kotak alat, Tanya Kala; Lainnya terlipat) dengan gaya baru: latar kertas lebih gelap, garis kanan tinta, item aktif berbingkai tinta. Kata hari ini tetap |
| D6 | **Kata, Baca (Baca Buku), Menu, halaman pelajaran**: pakai latar kertas, judul serif besar + garis ganda, kartu fokus bergaris tinta (satu per layar), Kala dengan pose sesuai konteks (A7 S16). Tanpa mengubah alur/isi |
| D7 | **Gerak**: Kala menyapa berkedip & melambai sekali saat Beranda dimuat; titik "sekarang" berdenyut halus maksimal 2 kali; semuanya mati saat reduced-motion. Tidak ada animasi berulang tanpa henti |
| D8 | **Mode gelap** setara (pita, kertas, rak, garis tinta memakai `--foreground`), medali Kala `#EDE6D6` (sudah ada) |

### Kriteria terima: CEFR (C), dari spek 10
| ID | Kriteria |
|---|---|
| C5a | Halaman pelajaran, di bawah judul: **capaian** → lencana "Mengacu CEFR B1" + `teks_ui` + rincian lipat "Deskriptor CEFR" (skala, level, ringkasan, "CEFR Companion Volume 2020, hlm. N" bertaut ke PDF resmi #page); **prasyarat** → "Disarankan mulai dari level B2" + "Terkait: <skala>"; **tidak_berlaku** → "Pelajaran bahasa Indonesia, tidak diukur dengan CEFR bahasa Inggris" |
| C5b | Unit Kursus Dasar: lencana level (bunyi-huruf: "A1 · jalur mulai dari nol"), `teks_ui`, deskriptor |
| C5c | Peta Belajar: rentang per tahap/level di punggung buku atau panel ("A2–B1"), dengan catatan kecil "Mengacu CEFR, bukan sertifikasi" sekali per halaman |
| C6 | "Terakhir diperiksa: <tanggal> · Tim LLL" di bawah pelajaran (pakai `reviewed_at` yang sudah ada) |
| C7 | `body_md`, `objectives`, `summary_md`, `task`, dan `sources` lama tidak berubah |
| C8 | Item `perlu_tinjau: true` tetap tampil, tanpa penanda ke pengguna (status internal) |

## Arsitektur
- **Token** (`app/globals.css`, `:root` & `.dark`): `--paper-dot`, `--ink-line` (= foreground), `--band` (= brand-tint), `--spine-a0..a2`, `--spine-fondasi..lanjut`, `--now` (kuning `#F2C14E`; teks di atasnya `--foreground`). Ubah nilai, jangan ganti nama token lama.
- **Komponen baru** `components/learn/`: `WavyBand`, `LearningPath` (SVG berliku dari daftar titik, aksesibel: `<ol>` tersembunyi visual + `aria-current`), `Bookshelf` + `BookSpine` (pakai/kembangkan `BookSpine` yang ada; tombol asli, `aria-pressed`), `FocusCard`, `CefrBadge`, `CefrDetail`, `ReviewedAt`.
- **Data CEFR**: migrasi `supabase/migrations/0029_cefr_mapping.sql` (idempoten): `study_lessons` + `cefr_kind text check in ('capaian','prasyarat','tidak_berlaku')`, `cefr_level text`, `cefr_label_path text`, `cefr_ui text`, `cefr_descriptors jsonb default '[]'`, `cefr_related jsonb default '[]'`; `course_units` + kolom yang sama (tanpa related) + `reviewed_at timestamptz`; tabel `cefr_descriptors(id text pk, scale, level, sublevel, summary_id, page int, page_kind, source_url)` read-only publik (RLS select untuk semua). Kode tahan bila kolom/tabel belum ada (42703/42P01/PGRST204/PGRST205) → blok CEFR tidak tampil.
- **Seed**: `content/cefr/mapping.json` (salin dari `Shared/lll-alur-v6/cefr/mapping.json` apa adanya) + `scripts/apply-cefr-mapping.mts` (UPDATE per slug hanya kolom baru + upsert bank; dry-run default, `--apply` untuk menulis). **Agen tidak menjalankan migrasi/seed ke produksi**; koordinator yang memasang setelah review.
- `lib/learning-path.ts`: tambah rentang CEFR per tahap/level dari data.

## Implementation plan
| Fase | Isi | Lulus bila |
|---|---|---|
| T1 | Token, latar kertas, `WavyBand`, `FocusCard`, sidebar (D1, D5, D8) | tsc/lint/build, screenshot terang+gelap |
| T2 | Beranda (D2, D7) | screenshot 375/1280, reduced-motion |
| T3 | Peta Belajar rak + panel + jalur (D3, D4) | tes `learning-path`, keyboard (Tab/Enter/Space pada buku), kontras punggung |
| T4 | Kata, Baca Buku, Menu, halaman pelajaran (D6) | screenshot |
| T5 | Migrasi 0029, mapping.json, skrip seed (dry-run), komponen CEFR (C5–C8) | tes skrip (150/12 slug, id bank lengkap), tes komponen tiga jenis, tahan tanpa kolom |
| T6 | Versi 0.3.0, CHANGELOG, README.md (100% Inggris) & README.id.md, gerbang antislop | Delivery Gate PASS/FAIL dengan bukti |

## Test plan
- Unit: `learning-path` (rentang CEFR, jalur 4 titik di awal/akhir level), `apply-cefr-mapping` dry-run (150 lessons + 12 units cocok slug DB dari `konten-sumber/slug-db.txt`, setiap id ada di bank, body tidak disentuh), komponen CEFR per jenis.
- Visual: screenshot 375 & 1280, terang & gelap: Beranda, Peta (rak + panel terbuka), Kata, Baca Buku, Menu, pelajaran capaian / prasyarat / tidak_berlaku, unit bunyi-huruf → `hasil/T-*.png`. Data CEFR di screenshot memakai Supabase lokal palsu yang diisi lewat skrip seed.
- Aksesibilitas: kontras punggung buku & badge (hitung rasio), keyboard rak & jalur, `aria-current`.
- Tanpa akun/data uji di produksi.
