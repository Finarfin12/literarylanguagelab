# 08 Spek: Pinjam buku modern di Internet Archive (Fase B6)

Tanggal 5 Des 2026. **Revisi 18:45:** dikerjakan di PR A3 (branch `v6/a3-profil`) setelah fase Profil, versi 0.3.2. Halaman Baca kini `/baca` (PR #4: tab OpenLibrary · Gutendex · Internet Archive di bawah Rak bacaan); segmen Baca di sini/Pinjam ditaruh di bawah tab Internet Archive. Kartu hasil memakai gaya kartu & `BookSpine` yang sudah ada di `/baca`.

## PRD
**Masalah:** tab Internet Archive hanya menampilkan buku domain publik. Buku modern di Internet Archive hanya bisa dipinjam (akun archive.org, waktu terbatas, dibaca di penampil IA). Pemilik ingin buku itu tetap bisa ditemukan dari aplikasi.

**Keputusan pemilik (5 Des):** fitur pinjam ditaruh di **tab Internet Archive**. Status pinjam diambil dari OpenLibrary; peminjaman terjadi di archive.org. Teks buku pinjaman **tidak** diambil atau ditampilkan di pembaca aplikasi (hak cipta; berkas IA terkunci).

**Fakta yang diuji koordinator (5 Des, curl):**
- `https://openlibrary.org/search.json?q=…&fields=title,author_name,first_publish_year,cover_i,ebook_access,lending_identifier_s` tanpa login: *The Road* (McCarthy) → `ebook_access: "borrowable"`, `lending_identifier_s: "laroute0000mcca"`. Nilai lain: `printdisabled`, `no_ebook`, `public`.
- Pencarian IA (`advancedsearch`) tidak bisa dipakai untuk status pinjam: `road0000mcca` hanya `access-restricted-item: true`, tidak di koleksi `inlibrary`.
- `https://archive.org/services/availability` menolak tanpa login ("Current user does not have access to scope").

### Kriteria terima
| ID | Kriteria |
|---|---|
| P1 | Di tab Internet Archive, di bawah kolom cari, ada pilihan dua segmen **Baca di sini** · **Pinjam** (pola Tabs DESIGN.md, bukan pill). Bawaan: Baca di sini. Pilihan tersimpan di localStorage bersama sumber |
| P2 | Baca di sini = perilaku sekarang (A6), tidak berubah |
| P3 | Pinjam: hasil dari OpenLibrary dengan `ebook_access = borrowable` saja dan `lending_identifier_s` valid (`^[A-Za-z0-9._-]{1,100}$`); 20 per halaman, "Muat lagi" tetap ada |
| P4 | Kartu Pinjam: sampul `covers.openlibrary.org/b/id/<cover_i>-M.jpg` (cadangan `BookSpine`), judul, penulis, tahun, tombol **"Pinjam di Internet Archive"** → `https://archive.org/details/<lending_identifier_s>` di tab baru (`target="_blank" rel="noopener noreferrer"`), dengan ikon tautan keluar |
| P5 | Satu kalimat penjelasan di atas hasil Pinjam: "Butuh akun archive.org. Buku dibaca di situs Internet Archive, jadi arti kata dan Tanya Kala tidak tersedia." |
| P6 | Buku pinjaman **tidak** pernah membuka `/gutenberg/…` dan route teks tetap menolaknya (403 dari A6 tetap berlaku) |
| P7 | Keadaan: memuat ("Mencari buku yang bisa dipinjam…"), kosong ("Tidak ada buku yang bisa dipinjam untuk kata ini. Coba Baca di sini atau kata lain."), galat ("OpenLibrary sedang bermasalah. Coba lagi sebentar lagi.") |
| P8 | Teks UI Indonesia, "kamu", tanpa em dash, tanpa "opsional"/"default"; dua tema; target sentuh ≥ 44 px; keyboard (Tab/Enter, `aria-selected`) |

### Non-goals
Meminjam atas nama pengguna, login archive.org di aplikasi, menampilkan isi buku pinjaman, sinkron progres baca dari IA, status antre/tersedia per salinan.

## Arsitektur
| File | Perubahan |
|---|---|
| `lib/ia-lending.ts` (baru, murni) | `buildLendingQuery(q, page)` → URL search.json dengan `fields` di atas; `mapLendingDoc(doc)` → `{ title, author, year, coverUrl, borrowUrl } \| null` (null bila bukan `borrowable` atau id tidak valid) |
| `app/api/ia/lending/route.ts` (baru) | Proxy OpenLibrary: `checkIpRateLimit`, timeout 8 dtk, cache 5 menit, `User-Agent: LiteraryLanguageLab/1.0` (tanpa email/data pribadi), filter `mapLendingDoc`, galat → pesan P7 |
| `app/(dashboard)/gutenberg/page.tsx` | Segmen Baca di sini/Pinjam di tab IA, kartu Pinjam, keadaan P7 |
| `app/(dashboard)/help/page.tsx`, `lib/feature-search.ts` | Satu kalimat tentang Pinjam |

Tanpa migrasi, tanpa dependency baru.

## Implementation plan
Fase **B6** di PR B (setelah B5), satu commit. Versi + CHANGELOG + README (EN 100% Inggris) / README.id.

## Test plan
| ID | Uji |
|---|---|
| T-P1 | Unit `ia-lending.test.mts`: `mapLendingDoc` menerima `borrowable`, menolak `printdisabled`/`no_ebook`/`public`/id tidak valid; `borrowUrl` = `https://archive.org/details/<id>`; query memuat `fields` yang dibutuhkan |
| T-P2 | Route dengan fetch tiruan: hanya item `borrowable` lolos, 5xx/timeout → pesan P7 |
| T-P3 | Langsung ≤ 4 permintaan ke openlibrary.org: cari "the road mccarthy" → minimal satu hasil, tombol mengarah ke archive.org/details/… |
| T-P4 | Regresi: Baca di sini, tab OpenLibrary & Gutendex tidak berubah; id pinjaman lewat `/gutenberg/ia:<id>` tetap 403 |
| V-P | Screenshot 375/1280 terang/gelap: segmen, hasil Pinjam, keadaan kosong & galat → `hasil/B6-*.png` |
Tanpa database; tanpa data uji.
