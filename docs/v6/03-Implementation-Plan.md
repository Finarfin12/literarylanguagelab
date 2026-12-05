# 03 Implementation plan

Repo `Finarfin12/literarylanguagelab`. Worktree path pendek `C:\dev\lll-v6`, branch dari `origin/main`. Commit **wajib** sebagai `finarfin112 <finarfinar112@gmail.com>` (Vercel memblokir penulis lain). Satu commit per fase. Dokumen ini disalin ke `docs/v6/` (`git add -f`). README dan CHANGELOG diperbarui setiap PR.

Dikirim dalam **tiga PR** agar bisa ditinjau bertahap. Tiap PR dibuka dengan Preview Vercel dan **tidak di-merge** sebelum koordinator memeriksa bukti dan pemilik menyetujui.

### PR A — Fondasi alur (branch `v6/a-alur`)
| Fase | Isi | Kriteria | Status sekarang | Lulus bila |
|---|---|---|---|---|
| A0 Ilustrasi | 6 pose Kala, ikon level & tahap, komponen `Kala` | K38 | Belum (hanya acuan `kala-vektor-manual.svg`) | Uji ukuran ≤ 8 KB/file, tanpa `<filter>`/`class`; screenshot lembar ilustrasi terang/gelap |
| A1 Navigasi & hub | primary-nav, bottom nav/Sidebar, `/kata`, Menu, label | K1, K10, K13–K14 | Belum | Uji `primary-nav`, `vocab-hub`, `menu-coverage` |
| A2 Beranda & onboarding | mode pemula, tiga pilihan onboarding | K5, K6 | Sebagian | Uji `next-step` lama + baru |
| A3 Peta Belajar | `learning-path`, `/belajar`, redirect Ruang I, Ctrl+K "Cari di materi" | K2–K3, K18 | Belum | Uji `learning-path` |
| A4 Halaman pelajaran | `lesson-markup`, Term, StepDiagram, WhyBox, waktu baca, audio, Berikutnya | K19–K22 | Belum | Uji `lesson-markup`; screenshot pelajaran contoh |
| A5 Tutorial awal | `tour`, `Tour.tsx`, atribut `data-tour` | K26–K28 | Belum | Uji `tour`; screenshot tiap langkah 375/1280 |

### PR B — Belajar aktif (branch `v6/b-belajar`, setelah PR A di-merge)
| Fase | Isi | Kriteria | Status | Lulus bila |
|---|---|---|---|---|
| B1 Refleksi, Tanya Kala, umpan balik | migrasi 0026, API, komponen | K23–K25 | Belum | Uji API (auth, batas ukuran) + screenshot |
| B2 Vocab Lab | `vocab-lab`, `/kata/lab` | K29, K31 | Sebagian (mesin `lib/exercises` sudah ada) | Uji `vocab-lab` |
| B3 Grammar Lab | `grammar-lab`, halaman per modul | K30, K31 | Sebagian (tipe `order`, data Kesalahan Umum ada) | Uji `grammar-lab` |
| B4 Panel Alat di pembaca | `reader-tools`, panel, `?text=` | K7–K9 | Belum | Uji `reader-tools` + screenshot |
| B5 Tutor AI | migrasi 0027, `tutor`, `/tutor`, gaya di Pengaturan | K32–K35 | Belum | Uji `tutor` (status, terlewat, konsep lemah) |

### PR C — Evaluasi & perapian (branch `v6/c-evaluasi`, setelah PR B)
| Fase | Isi | Kriteria | Status | Lulus bila |
|---|---|---|---|---|
| C1 Placement bertahap | `placement-stages`, migrasi 0028 | K36 | Sebagian (tes adaptif sederhana ada) | Uji `placement-stages` |
| C2 Simulasi ujian pilot | `/ujian`, satu paket gaya B1 orisinal (draft) | K37 | Belum | Uji penilaian otomatis + kunci tidak bocor ke klien |
| C3 Baca & ruang ringkas | `/library` bertab, `SECTION_LIMIT` | K11, K12 | Belum | `menu-coverage` lulus |
| C4 Gabung & label jujur | 05-Audit §B–D, Komunitas bertab di Lainnya | K16, K17 | Belum | Uji `tool-labels` |
| C5 Rilis | README/CHANGELOG/versi, `docs/v6`, SESSION_HANDOFF | — | — | PR + Preview READY |

Konten baru (soal ujian, teks "Kenapa ini penting", istilah) ditulis **orisinal** dan berstatus draft. Sumber yang tidak pasti ditandai `[perlu cek]`, dan materi buku/ujian resmi tidak disalin.
