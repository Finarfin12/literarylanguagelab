# 15 Spek: Penyesuaian halaman Profil (PR A3)

Tanggal 5 Des 2026. Dari screenshot pemilik di produksi (`/profile`, mode gelap). Branch `v6/a3-profil` dari `main` (setelah PR #4, merge d47a8fe). Dikerjakan **sebelum** PR admin-mcp. Versi 0.3.1.

## PRD
**Temuan (screenshot + kode `app/(dashboard)/profile/page.tsx`, `components/profile/LevelProgressCard.tsx`, `lib/levels.ts`):**
| No | Temuan | Kenapa masalah |
|---|---|---|
| P1 | Halaman masih gaya lama (belum ikut desain gabungan): avatar bulat merah muda besar berisi "Ii", kartu-kartu seragam | Tidak konsisten dengan Beranda/Peta/Kata |
| P2 | "Level CEFR A2" dan "Level per keterampilan" (5 baris semua A2) terpisah dari "Progres menuju B1" | Informasi yang sama tersebar di tiga kartu |
| P3 | "Belum ada bukti" dan "Bukti terakhir: exercise-session" | Bahasa teknis (slug), tidak memberi langkah berikutnya |
| P4 | "Penuhi semua syarat di atas untuk membuka Tes Naik Level" | **Fitur terkunci oleh syarat**, bertentangan dengan keputusan pemilik (tanpa fitur terbuka setelah syarat/streak) dan teks Peta "Tidak ada yang terkunci" |
| P5 | Pencapaian "Early Adopter", "Vocab Explorer", "Kutu Buku" + ikon ✨ | Gamifikasi (pemilik: tanpa game); ikon AI generik |
| P6 | Statistik: "0 Idiom" (tabel idiom masih kosong), "Review Minggu Ini 0" padahal 31 kata jatuh tempo, satu kartu (Kosakata) diwarnai penuh tanpa alasan | Angka yang tidak membantu / menyesatkan, sorotan acak |
| P7 | Aktivitas "Saved Word: Hesitation" | Bahasa Inggris & format mentah |
| P8 | "0 Pengikut · 1 Mengikuti" di kepala profil | Fitur komunitas (sudah dipindah ke Menu → Lainnya) mendominasi profil belajar |
| P9 | "Tentang Saya: Belum ada biografi" | Kartu kosong |

### Kriteria terima
| ID | Kriteria |
|---|---|
| R1 | **Kepala profil** gaya gabungan: pita hijau bergelombang, nama serif besar, "Bergabung sejak …", avatar inisial memakai token (`--brand-tint`/`--brand-ink`), Kala kecil (membaca), tombol "Edit profil". Angka pengikut **tidak** di kepala; dipindah ke baris kecil "Komunitas: 0 pengikut · 1 mengikuti" di bagian bawah, disembunyikan bila keduanya 0 |
| R2 | **Satu kartu "Rapor level"** (kartu fokus bergaris tinta): level sekarang besar ("A2 · Dasar", "Mengacu CEFR, bukan sertifikasi") + tabel 5 keterampilan (Membaca, Kosakata, Grammar, Menyimak, Menulis & berbicara): level, kemajuan menuju level berikutnya (bilah + teks biasa, mis. "2 dari 5 latihan, rata-rata 32%, target 70%"), dan **satu tautan langkah berikutnya** per keterampilan (mis. Menyimak → "Coba Listening Test"; Membaca → "Baca teks B1 di Kata › Teks") |
| R3 | Label sumber bukti dalam bahasa Indonesia lewat peta (`exercise-session` → "Latihan grammar", dsb.); tidak ada slug mentah di UI |
| R4 | **Tes Naik Level selalu bisa diambil.** Syarat ditampilkan sebagai "Tanda kesiapan" dengan teks "Kamu bisa ikut tes kapan saja. Tanda di atas membantu memperkirakan kesiapanmu." Masa jeda antar-tes (cooldown) tetap, ditampilkan jujur: "Tes berikutnya bisa diambil mulai <tanggal>". Ubah juga halaman `/english-lab/level-test` dan `lib/level-up-target.ts` agar kesiapan tidak memblokir (hanya cooldown). Tes `lib/levels` diperbarui |
| R5 | **Pencapaian/lencana dihapus** dari profil (kode boleh tetap, tidak dirender) |
| R6 | **Ringkasan belajar** (bukan "Statistik"): Kata tersimpan, Perlu diulang sekarang (jatuh tempo, tautan Ulang), Teks dibaca, Modul selesai, Review 7 hari terakhir. Tanpa kartu Idiom selama idiom kurasi belum ada; ukuran kartu sama, sorotan hanya untuk "Perlu diulang" bila > 0 |
| R7 | **Aktivitas terakhir** maks 5, bahasa Indonesia, waktu relatif ("Menyimpan kata *hesitation* · 2 hari lalu"); tautan "Lihat semua" ke riwayat |
| R8 | "Tentang saya" hanya tampil bila ada biografi; bila kosong, tidak ada kartu (ajakan isi bio ada di halaman Edit profil) |
| R9 | Antislop A7 (tanpa ✨, tanpa kapital renggang, tanpa panah dekoratif), terang & gelap AA, 375 px tanpa luber, keyboard |

## Arsitektur
- `app/(dashboard)/profile/page.tsx` disusun ulang; komponen `components/profile/ProfileHeader.tsx`, `LevelReport.tsx` (gantikan `LevelProgressCard` di profil), `LearningSummary.tsx`, `RecentActivity.tsx`.
- `lib/evidence-labels.ts` (murni): peta sumber bukti → label Indonesia + tautan langkah berikutnya per keterampilan.
- `lib/levels.ts` / `lib/level-up-target.ts`: pisahkan `readiness` (informasi) dari `allowed` (hanya cooldown); halaman level-test memakai aturan baru.
- Tanpa migrasi.

## Implementation plan
R-1 rapor level + kesiapan tidak memblokir (R2–R4) → R-2 kepala, ringkasan, aktivitas, hapus lencana (R1, R5–R8) → R-3 screenshot, versi 0.3.1, CHANGELOG, README EN/ID, gerbang antislop.

## Test plan
- Unit: `evidence-labels` (semua sumber yang ada di DB/kode terpetakan), `level-up-target` (belum siap tetapi cooldown lewat → boleh tes; cooldown aktif → tidak boleh, dengan tanggal), `levels` tes lama disesuaikan.
- Screenshot `/profile` 375/1280 terang+gelap: pengguna A2 tanpa bukti, pengguna dengan bukti sebagian, biografi kosong vs ada, pengikut 0 vs > 0; `/english-lab/level-test` saat belum siap → tombol mulai tersedia → `hasil/P-*.png`.
- Data uji hanya Supabase lokal palsu; tanpa data uji produksi.
