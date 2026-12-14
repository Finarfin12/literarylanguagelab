# Seluruh Modul Belajar: aktivasi E2 (0.5.35)

Registry meliputi 150 pelajaran published dalam 30 modul. Setiap pelajaran memiliki situasi, bacaan bertahap, dua aktivitas sela, dan satu praktik akhir. Materi lengkap, sumber, tugas, kuis, kontrol penyelesaian dan progres lama tetap tersedia. Pemeriksaan objektif tidak menggantikan penilaian mutu tulisan terbuka.

Registry server menggabungkan 147 pelajaran baru dan tiga pilot r2 yang tidak diubah. Hash bacaan dan hash canonical seluruh manifest/kunci diperiksa sebelum latihan tersedia. GET, HEAD, RSC dan prefetch hanya membaca kesiapan. POST Mulai latihan membuat atau melanjutkan sesi dengan identitas server. Penilaian tetap server-private; latihan tidak menulis skill evidence, SRS, CEFR atau lesson progress.

## Kontrak integrasi dan pemulihan

1. Perbarui snapshot published cloud secara baca saja dan bandingkan slug, status, hash bacaan, active revision, seluruh field private dan usage. Tiga pilot r2/history harus identik. Drift menghentikan batch.
2. Export typed SQL dari authoring canonical untuk tepat 147 pelajaran baru, dalam batch eksplisit maksimal sepuluh slug. Jangan menerbitkan draft. Gunakan UUID tetap dalam artifact reviewed, key_version SHA256 dan per-field expected readback. Tidak diperlukan perubahan 0040/0041 atau DDL baru.
3. Transaksi memiliki lock_timeout 5s dan statement_timeout 30s. Kunci study_lessons SHARE, lalu journey_activity_results, journey_sessions, journey_private.activity_keys dan journey_private.revisions dalam urutan konsisten. Verifikasi exact old state dan bacaan published setelah lock, sebelum insert. Insert draft, tiga key typed, lalu publish; bandingkan seluruh field sebelum COMMIT.
4. Readback setelah COMMIT memakai authoring canonical independen dari exporter SQL. Cocokkan 147 revision baru, 441 key baru dan tiga pilot yang tetap utuh. Timeout/commit ambigu wajib dicari berdasarkan exact UUID, tidak di-retry buta.
5. Pemulihan hanya retire revision baru dengan exact ID reviewed, hash/full-field cocok dan usage nol setelah table lock yang sama. Jangan delete key/history atau menimpa revisi. Jika sudah dipakai, hentikan rollback dan siapkan forward-fix additive untuk review.
6. Sesudah DB diverifikasi, sinkronkan package/lock, README EN/ID, CHANGELOG dan bantuan ke versi monoton terhadap main. Aktivasi E2 menggunakan 0.5.35 setelah aplikasi 0.5.34.

## Hasil aktivasi 14 Desember 2026

147 revisi dan 441 kunci dipasang dalam 15 transaksi, paling banyak 10 slug tiap transaksi. UUID draf yang sudah direview tetap. Perbandingan per-field sebelum dan sesudah COMMIT cocok seluruhnya. Produksi memiliki 150 revisi published, tiga retired, dan 459 kunci termasuk sejarah. Tiga pilot r2 beserta seluruh baris sejarah/kuncinya, hash 150 bacaan, profil, progres dan bukti belajar identik pada snapshot sebelum/sesudah. Flag Modul Belajar tetap aktif; tidak ada DDL atau data pengguna yang diubah.

Review otomatis mencakup seluruh 147 pelajaran/441 soal dan hash artifact. Sampel yang benar-benar dibaca pada sesi aktivasi adalah 30 pelajaran/90 soal lintas seluruh 30 modul, bukan klaim review editorial manual penuh. Distraktor sering sengaja mudah dan latihan ini memeriksa keputusan objektif, bukan menilai karya tulis terbuka atau kemampuan profesional. Tidak ada sampel yang ditahan. Simulasi PostgreSQL lokal menjalankan delapan kelompok, termasuk fault sebelum COMMIT, table-lock writer tanpa advisory lock, replay, readback exact, dan penolakan rollback setelah usage.

## Batas verifikasi

Hasil E1 dan bukti TCP setelah COMMIT tersedia terpisah; enam kelompok TCP lokal sudah lulus. Bukti aktivasi tersimpan di `hasil/e2-activation-20261214` pada workspace bersama. Readback produksi membuktikan data aktif dan cocok dengan source; itu tidak menggantikan uji UI dengan login produksi, yang tetap NOT RUN sesuai keputusan pengguna. Tidak ada akun produksi sintetis baru, provider AI baru, panggilan AI berbayar atau email nyata. Pemulihan tidak dijalankan: retire hanya boleh bila hash/full-field dan usage nol masih cocok; bila sudah dipakai, hentikan dan review forward-fix additive.
