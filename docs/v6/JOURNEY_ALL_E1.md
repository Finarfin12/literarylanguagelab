# Seluruh Modul Belajar: kandidat E1

Kandidat lokal meliputi 150 pelajaran published dalam 30 modul. Setiap pelajaran memiliki situasi, bacaan bertahap, dua aktivitas sela, dan satu praktik akhir. Materi lengkap, sumber, tugas, kuis, kontrol penyelesaian dan progres lama tetap tersedia. Pemeriksaan objektif tidak menggantikan penilaian mutu tulisan terbuka.

Registry server menggabungkan 147 pelajaran baru dan tiga pilot r2 yang tidak diubah. Hash bacaan dan hash canonical seluruh manifest/kunci diperiksa sebelum latihan tersedia. GET, HEAD, RSC dan prefetch hanya membaca kesiapan. POST Mulai latihan membuat atau melanjutkan sesi dengan identitas server. Penilaian tetap server-private; latihan tidak menulis skill evidence, SRS, CEFR atau lesson progress.

## Rencana integrasi E2 setelah review

1. Perbarui snapshot published cloud secara baca saja dan bandingkan slug, status, hash bacaan, active revision, seluruh field private dan usage. Tiga pilot r2/history harus identik. Drift menghentikan batch.
2. Export typed SQL dari authoring canonical untuk tepat 147 pelajaran baru, dalam batch eksplisit maksimal sepuluh slug. Jangan menerbitkan draft. Gunakan UUID tetap dalam artifact reviewed, key_version SHA256 dan per-field expected readback. Tidak diperlukan perubahan 0040/0041 atau DDL baru.
3. Transaksi memiliki lock_timeout 5s dan statement_timeout 30s. Kunci study_lessons SHARE, lalu journey_activity_results, journey_sessions, journey_private.activity_keys dan journey_private.revisions dalam urutan konsisten. Verifikasi exact old state dan bacaan published setelah lock, sebelum insert. Insert draft, tiga key typed, lalu publish; bandingkan seluruh field sebelum COMMIT.
4. Readback setelah COMMIT memakai authoring canonical independen dari exporter SQL. Cocokkan 147 revision baru, 441 key baru dan tiga pilot yang tetap utuh. Timeout/commit ambigu wajib dicari berdasarkan exact UUID, tidak di-retry buta.
5. Pemulihan hanya retire revision baru dengan exact ID reviewed, hash/full-field cocok dan usage nol setelah table lock yang sama. Jangan delete key/history atau menimpa revisi. Jika sudah dipakai, hentikan rollback dan siapkan forward-fix additive untuk review.
6. Sesudah DB diverifikasi, sinkronkan package/lock, README EN/ID, CHANGELOG dan bantuan untuk versi 0.5.34 bila masih monoton terhadap main saat itu. Push/PR/Preview, merge dan deploy berada di E2/E3, bukan E1. Nomor versi perlu diperiksa ulang jika main bergerak.

## Batas verifikasi

Hasil aktual berada di laporan evidence E1. Dokumen ini bukan bukti deploy. Auth produksi tambahan tetap NOT RUN sesuai keputusan pengguna. Simulasi putus TCP setelah COMMIT tetap terbuka sampai dibuktikan, tanpa waiver. Tidak ada provider AI baru, panggilan AI berbayar atau email nyata dalam pengujian.
