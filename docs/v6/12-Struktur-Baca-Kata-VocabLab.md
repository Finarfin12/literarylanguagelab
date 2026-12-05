# 12 Spek: Baca = cari buku, Kata = semua soal kata + grammar + teks, dan Vocab Lab

Tanggal 5 Des 2026. Permintaan pemilik (16:20, dengan screenshot produksi `literarylanguagelab.my.id`).

## PRD
**Keputusan pemilik:**
1. **Baca** adalah tempat mencari & membaca buku dari **Gutendex, OpenLibrary, dan Internet Archive**.
2. **Library teks** (teks berjenjang A1–C2, "Buat & Tambah Teks") **masuk ke Kata, sebagai tab**.
3. **Grammar Dasar, Grammar Intermediate, Grammar Pro** masuk ke Kata, disatukan dalam satu bagian **Grammar**.
4. **Vocab Lab** dibuat fiturnya (sekarang berlabel "Segera").
5. Semua fitur yang berhubungan dengan **kata** ada di Kata.

**Data produksi (dicek 5 Des):** `grammar_topics` 23 topik (A1 8, A2 7, B1 5, C1 3, B2 0); `texts` 46 baris (layar menampilkan 22 untuk filter level); `core_words` 2.800; `idioms` **0 baris** (halaman Idiom kosong); `vocabulary` punya kolom SRS (`mastery_level, next_review_at, repetition_count, interval, efactor, consecutive_correct, error_modifier, context_sentence`).

### Struktur baru
**Baca** (`/gutenberg` jadi isi utama `/baca`; `/gutenberg` tetap jalan/redirect):
- Tab sumber: OpenLibrary · Gutendex · Internet Archive (+ segmen Baca di sini / Pinjam dari spek 08 bila B6 sudah ada).
- "Rak bacaan" di atas pencarian: buku yang sedang dibaca + lanjut halaman.
- Pembaca tidak berubah.

**Kata** (`/kata`) dengan tab:
| Tab | Isi | Asal |
|---|---|---|
| **Kata** (bawaan) | Blok Review (N jatuh tempo), Tersimpan, Kosakata Inti, Kamus (Word Lookup A–Z), Idiom, Glosarium | `/review`, `/vocabulary`, `/vocabulary/core`, `/tools/a-z-dictionary`, `/idioms`, `/glossary` |
| **Vocab Lab** | Fitur baru (lihat di bawah) | `/kata/lab` |
| **Grammar** | Tiga kelompok: **Dasar** (A1–A2, 15 topik), **Intermediate** (B1–B2, 5 topik), **Pro** (C1–C2, 3 topik) + Grammar Clinic | `/english-lab/grammar`, `/english-lab/grammar/[slug]`, `/english-lab/grammar-clinic` |
| **Teks** | Library teks berjenjang (filter level, cari, Pratinjau), Buat & Tambah Teks, OCR Lens | `/library`, `/library/add`, `/library/add/ocr` |
| **Alat kata** (daftar ringkas di bawah tab Kata) | Literary Synonyms, Nuance Detector, Lexicon Search, Slang Decoder, Untranslatables, Time Traveler (makna kata dari masa ke masa), Semantic Map | `/tools/*`, `/english-lab/slang-decoder` |

Tab memakai URL (`/kata?tab=grammar` atau `/kata/grammar`), bisa dibagikan & tombol kembali bekerja. Route lama tetap hidup (tidak dihapus), dan Menu/Sidebar/Ctrl+K menunjuk ke lokasi baru. Flashcard SRS (`/english-lab/flashcard`) digabung ke Vocab Lab (format Kartu) → redirect.

### Vocab Lab
Latihan kosakata tanpa game/streak/poin. Satu sesi = 10 butir, ±5 menit.
| ID | Kriteria |
|---|---|
| V1 | **Sumber kata**: pilih "Kata tersimpan" (jatuh tempo dulu, lalu yang lemah) atau "Kosakata Inti level kamu" (dari `core_words` sesuai `profiles.cefr_level`). Bila tersimpan < 10, sisa diisi dari Kosakata Inti dengan keterangan |
| V2 | **7 format**: Kartu (lihat → ingat → balik), Pilihan ganda (arti Indonesia), Pasangkan (4 pasang), Ketik kata dari arti, Isi kalimat (cloze dari `context_sentence` atau contoh core word), Dikte (TTS browser, ketik yang didengar), Terjemahkan kalimat pendek (dinilai longgar: normalisasi huruf/tanda baca; tanpa AI) |
| V3 | **Pemilih format per kata** (`lib/vocab-lab.ts`, murni): kata baru/lemah → Kartu/Pilihan ganda; menengah → Pasangkan/Isi kalimat; kuat → Ketik/Dikte/Terjemahkan. Format bervariasi dalam satu sesi |
| V4 | **Pengecoh** pilihan ganda/pasangkan dari `core_words` level & kelas kata yang sama, tanpa duplikat arti |
| V5 | **Hasil memperbarui SRS** kata tersimpan dengan algoritma yang sudah dipakai `/review` (tidak membuat algoritma kedua). Kata Kosakata Inti tidak masuk SRS kecuali pengguna menekan "Simpan ke Kata" |
| V6 | **Akhir sesi**: jumlah benar, daftar kata yang salah (dengan arti & contoh), tombol "Ulang yang salah" dan "Simpan ke Kata". Tanpa skor besar/konfeti; Kala pose merayakan kecil |
| V7 | Keyboard penuh (Enter jawab, angka 1–4 untuk pilihan), `aria-live` untuk benar/salah, target sentuh ≥ 44 px, terang & gelap, reduced-motion |
| V8 | Tanpa AI dan tanpa migrasi baru bila memungkinkan; bila butuh catatan sesi, tabel `vocab_lab_sessions(user_id, started_at, items jsonb, correct int)` RLS per pengguna, dan kode tahan bila tabel belum ada |

### Kriteria struktur
| ID | Kriteria |
|---|---|
| S1 | Tab bawah HP & Sidebar: Baca membuka pencarian buku; Kata membuka hub bertab |
| S2 | Grammar dikelompokkan Dasar/Intermediate/Pro dari `grammar_topics.cefr_level`; kelompok kosong (B2) tidak membuat ruang kosong; tiap topik membuka halaman topik yang ada |
| S3 | Tab Teks menampilkan Library teks lengkap (filter "Level kamu", Semua, A1–C2, cari, Pratinjau, hapus milik sendiri) + Buat & Tambah Teks + OCR Lens |
| S4 | Idiom: karena tabel kosong, kartu Idiom menampilkan keadaan kosong yang jujur ("Daftar idiom sedang disiapkan") dan **dilaporkan ke koordinator**; jangan mengarang isi |
| S5 | Semua route lama tetap 200/redirect; `tests/menu-coverage.test.mts` diperbarui; Ctrl+K menemukan Vocab Lab, Grammar Dasar/Intermediate/Pro, Library teks di lokasi baru |
| S6 | Antislop A7 tetap: tombol "Buat & Tambah Teks" tanpa ikon ✨ (pakai ikon tambah/pena), label tidak kapital renggang |

## Arsitektur
- `lib/kata-tabs.ts` (murni): definisi tab, item tiap tab, pemetaan route lama → tab.
- `app/(dashboard)/kata/layout.tsx` + `kata/page.tsx` (tab Kata), `kata/grammar/page.tsx`, `kata/teks/page.tsx` (membungkus komponen Library yang ada), `kata/lab/page.tsx` (Vocab Lab).
- `lib/vocab-lab.ts` (murni, diuji): pemilihan kata, format, pengecoh, penilaian ketik/terjemah longgar, ringkasan sesi.
- `components/vocab-lab/*`: satu komponen per format + `Session`.
- API `app/api/vocab-lab/route.ts`: `requireUser()`, ambil kata (tersimpan/inti), simpan hasil lewat fungsi SRS yang ada; batas ukuran input.
- `app/(dashboard)/baca/page.tsx` (atau `/gutenberg` dijadikan Baca) + Rak bacaan; `lib/primary-nav.ts` diperbarui.

## Implementation plan
Gabung ke PR A2 yang sedang berjalan (branch `v6/a2-tampilan`) sebagai fase lanjutan, karena menyentuh halaman yang sama:
| Fase | Isi |
|---|---|
| T7 | Struktur: Baca = cari buku + Rak bacaan; Kata bertab (Kata, Grammar, Teks, Alat kata); redirect & menu (S1–S6) |
| T8 | Vocab Lab (V1–V8), Flashcard SRS digabung |
| T9 | Versi 0.4.0 (atau gabung ke 0.3.0 bila PR belum dibuka), CHANGELOG, README EN/ID, gerbang antislop |

## Test plan
- Unit `vocab-lab.test.mts`: pemilihan & urutan (jatuh tempo dulu), pemilih format per tingkat, pengecoh unik & selevel, penilaian longgar ketik/terjemah, pembaruan SRS memanggil fungsi yang ada.
- Unit `kata-tabs.test.mts`: semua route lama terpetakan, grammar dikelompokkan benar (A1–A2 / B1–B2 / C1–C2), kelompok kosong disembunyikan.
- `menu-coverage` diperbarui; uji redirect `/english-lab/flashcard`.
- Screenshot 375/1280 terang+gelap: Baca (cari + Rak bacaan), Kata tiap tab, Grammar tiga kelompok, Teks, Vocab Lab tiap format + akhir sesi → `hasil/T7-*.png`, `hasil/T8-*.png`.
- Keyboard & `aria-live` Vocab Lab. Data uji hanya di Supabase lokal palsu; tanpa akun/data uji di produksi.
