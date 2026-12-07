# Review independen — Core A1 batch 01, draft v2

Reviewer: Astraiya
Tanggal: 2026-12-07 (Asia/Jakarta)
Penulis konten: Sonnettia
Artefak: `Transfers/05a4bd13-d0b7-4abc-a8d9-04a02548d372/content-draft-v2.json`
SHA-256 terverifikasi: `aca4d6cc236cbc64c3db01f4aa04529c3bc0bfcce253bcaabc551cb2c09f66aa`
Baseline yang dinyatakan artefak: `a4548a82719cf7919ba36389e408af40cbd7b8ac` (main a4548a8; versi v0.5.11 menurut handoff, tidak diperiksa ke repo).

**Keputusan konten: PASS — 25 pass, 0 revise. Tidak ada koreksi wajib.** Persetujuan ini berlaku untuk isi 25 entri pada hash di atas, dalam batas satu sense pembelajaran per lemma. Ini memenuhi gerbang review independen konten; bukan keputusan bahwa implementasi, patch data, atau publikasi telah lulus.

## Cara dan lingkup pemeriksaan

Membaca sendiri seluruh entri JSON dan keempat dokumen `30-Kosakata-A1-Batch01/01-PRD.md` sampai `04-Test-Plan.md`. Keputusan didasarkan pada hubungan sense, POS, arti ID, definisi EN, contoh, dan batas forms; laporan Terriya dibaca sesudah penilaian awal seluruh entri untuk pembandingan, bukan sebagai dasar persetujuan. Dua titik tata bahasa diperiksa dengan rujukan publik di bawah.

Pemeriksaan struktur dengan PowerShell `ConvertFrom-Json` dan `Get-FileHash`: tepat 25 entri, 25 word unik, urutan sama dengan daftar PRD, band berurutan 1–25, tidak ada translation_id/example/pos kosong, dan satu-satunya perubahan expected → proposed pada definition_en adalah `he`. Perbandingan ini terhadap nilai expected di artefak, bukan pembacaan database atau baseline Git.

## Keputusan setiap entri

| No. | Word | Keputusan | Penilaian independen |
|---:|---|---|---|
| 1 | the | pass | `a door` memperkenalkan objek sebelum `the door`; rujukan tertentu dan definisi EN tentang penyebutan sebelumnya sama-sama terwujud. Dua kalimat pendek diperlukan untuk konteks. |
| 2 | be | pass | `is` menghubungkan bag dengan lokasi `on the chair`. Arti berada sesuai sense lokasi; tidak memaksa semua penggunaan be berarti berada. Bentuk is sah untuk subjek tunggal. |
| 3 | and | pass | Menghubungkan dua frasa nomina setara, `a pen` dan `a book`; arti dan, conjunction, dan sense benda cocok. |
| 4 | of | pass | `name of your school` menyatakan hubungan nama dengan hal yang dinamai; arti ID menjelaskan fungsi yang memang terlihat. Kata pemiliknya di sense dipahami sebagai pengemban nama, bukan kepemilikan hukum. Ada saran redaksi opsional di bawah. |
| 5 | to | pass | `walk to school` menunjukkan tujuan gerak, sesuai ke dan preposition; tidak tercampur penanda infinitif. |
| 6 | a | pass | `a new pen` satu nomina dapat dihitung yang belum ditentukan identitasnya. Penjelasan penanda membantu pemula, dan determiner tepat; forms an tidak perlu dicontohkan di sense ini. |
| 7 | in | pass | Kunci berada di dalam tas, sesuai arti dan preposition. `are` cocok dengan keys; tidak mencampur sense waktu. |
| 8 | have | pass | `has a red bag` menunjukkan kepemilikan, bukan auxiliary perfect. Infleksi has sesuai She dan tersedia di forms. |
| 9 | it | pass | Antecedent bag tunggal dan eksplisit; It subjek pada kalimat berikutnya. Arti untuk benda tunggal cocok dengan sense ini tanpa mengklaim semua pemakaian it. |
| 10 | you | pass | Lawan bicara menjadi subjek `can sit`; kamu/Anda sesuai. Sense tunggal boleh dipilih tanpa harus mengajarkan kalian sekaligus. |
| 11 | he | pass | Brother menjadi antecedent jelas dan He subjek `has`. Koreksi EN ke subject pronoun memperbaiki kesalahan fungsi. Him adalah bentuk objek, bukan pengganti He pada posisi ini; keberadaannya di forms tidak memperluas persetujuan sense. |
| 12 | for | pass | `a bag for school` menunjukkan peruntukan/kebutuhan tas; cocok dengan untuk dan preposition. Tidak dialihkan ke durasi atau penerima. |
| 13 | they | pass | Friends jamak menjadi antecedent; They subjek dan are sesuai. Mereka tepat untuk sense beberapa orang, meskipun definisi EN existing lebih luas. |
| 14 | not | pass | `not tired` menyangkal sifat setelah am; arti tidak dan POS adverb sesuai kerangka pembelajaran ini. Tidak mengajarkan bentuk salah tanpa be. |
| 15 | that | pass | That mendahului house sehingga determiner, bukan pronoun atau conjunction. Arti itu dan sense jarak cocok; jarak ditetapkan melalui konteks penunjukan, tidak perlu dinyatakan dengan over there. |
| 16 | we | pass | Subjek mencakup pembicara dan orang lain. Kami/kita mempertahankan dua kemungkinan keikutsertaan lawan bicara yang tidak dibedakan dalam we. |
| 17 | on | pass | Cangkir berada di permukaan meja; arti di atas disertai batas menyentuh permukaan mencegah pembacaan sekadar lebih tinggi. Preposition tepat. |
| 18 | with | pass | `with my sister` menyatakan pendamping, sesuai bersama dan sense orang lain. Tidak mencampur fungsi alat. |
| 19 | this | pass | This mendahului book sehingga determiner. Ini dan sense benda tunggal dekat konsisten; definisi EN existing yang lebih luas tidak harus diubah. |
| 20 | i | pass | Primary key i dipertahankan; contoh memakai I kapital sebagai subjek. Saya/aku cocok, tanpa menerapkan arti itu pada me/my/mine. |
| 21 | do | pass | `do my homework` merupakan verba utama mengerjakan kegiatan; bukan auxiliary pertanyaan/negasi. Kolokasi alami dan arti sesuai. |
| 22 | as | pass | Pada `as tall as my brother`, as pertama memodifikasi tingkat tall dan dapat dilabeli adverb. Arti dan sense membatasi pembelajaran ke kesamaan tingkat, bukan identitas dua orang. POS ini tidak berlaku otomatis untuk as kedua atau sense as lain. |
| 23 | at | pass | `at home` ungkapan lokasi alami; di membantu dan sesuai preposition. Tidak mengaburkan contoh dengan sense waktu. |
| 24 | she | pass | Sister antecedent jelas dan She subjek has; arti serta POS konsisten. Dua kalimat singkat membuat rujukan dapat dipahami tanpa konteks luar. |
| 25 | but | pass | Kecil dan berat tidak berlawanan secara logis, tetapi dapat membentuk kontras terhadap harapan; arti ID secara eksplisit mencakup kontras. Dua klausa terhubung alami dan tanda baca sesuai. |

## Konsistensi dan batas persetujuan

- Contoh seluruh entri pendek, gramatikal, dan masuk akal untuk pengenalan fungsi yang dipilih. Penilaian kemudahan ini editorial; tidak memvalidasi seluruh kosakata contoh terhadap daftar CEFR.
- Definisi EN existing boleh lebih luas daripada sense ID tunggal; tidak ada pertentangan yang memerlukan perubahan EN tambahan. Perubahan EN hanya he sesuai pengecualian PRD.
- Be/is dan have/has memakai infleksi alami. Tidak ada tuntutan mengganti contoh agar cocok dengan pencarian literal lemma.
- This/that tampil sebagai determiner; it/he/she/they memiliki rujukan eksplisit. You/we/i tidak memerlukan antecedent karena merujuk peserta percakapan.
- Daftar forms diperlakukan sebagai data existing yang dipertahankan, bukan daftar sinonim atau bentuk yang selalu berbagi POS/arti. Misalnya him/his, its, those/these, beings, serta bentuk informal tidak mendapat pengesahan baru melalui review ini. Tidak ada usulan perubahan forms, tema, rank, atau level.
- Metadata menyebut NGSL 1.2, penulis sumber, URL, CC BY-SA 4.0, dan atribusi adaptasi. Pernyataan bahwa materi baru orisinal berasal dari penulis; tidak ada audit kemiripan menyeluruh atau audit lisensi independen. Band A1 di aplikasi tidak dinilai sebagai CEFR tervalidasi.
- JSON masih berstatus draft-review-only dan semua field review masih pending. Itu tidak diubah diam-diam. Laporan bertanggal dan terikat hash ini adalah bukti keputusan independen; pelaksana perlu mengaitkan bukti kedua reviewer pada artefak/gerbang penerapan sesuai spek. Pending bukan bukti izin menulis DB.

## Saran opsional, tidak menghalangi

1. `of`: sense dapat dibuat lebih presisi menjadi “hubungan nama dengan sesuatu yang dinamai”, mengikuti arti ID. Redaksi sekarang tetap dapat diterima untuk contoh sekolah.
2. `as`: pada dokumentasi penyajian, pertahankan keterangan bahwa POS adverb menunjuk as pertama. Tidak perlu mengganti contoh atau memperluas semua sense as dalam batch ini.

Tidak ada permintaan revisi draft. Jika isi diubah setelah hash ini, keputusan harus dipetakan ulang ke entri yang berubah.

## Rujukan pemeriksaan terarah

- [British Council — Personal pronouns](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/personal-pronouns): badan halaman terbaca pada 2026-12-07. Tabel membedakan he sebagai subject dan him sebagai object; bagian berikutnya menjelaskan fungsi subjek/objek. Mendukung pemeriksaan he dan konsistensi pronoun, bukan validasi level seluruh batch.
- [Oxford Learner’s Dictionaries — as, adverb](https://www.oxfordlearnersdictionaries.com/definition/english/as_2): isi hasil pencarian yang terbaca memuat label adverb dan pola perbandingan as…as untuk orang/benda/situasi. Mendukung klasifikasi pada konstruksi yang dipilih; tidak mendukung generalisasi semua as sebagai adverb.
- [Cambridge — As … as](https://dictionary.cambridge.org/grammar/british-grammar/as-as): cuplikan pencarian mendukung pola as + adjective/adverb + as untuk kesamaan pada suatu aspek. Pembukaan halaman penuh melalui alat web gagal; tidak diklaim telah dibaca penuh. Penilaian as juga ditopang rujukan Oxford dan analisis fungsi pada contoh draft.

## Yang tidak diperiksa dan perubahan berkas

Tidak membaca atau mengubah repo/database, tidak memeriksa baseline aktual di Git, tidak menjalankan aplikasi/SQL/import/tes implementasi, tidak login atau memakai akun pengguna, dan tidak menerbitkan materi. Tidak memeriksa orisinalitas dengan layanan pendeteksi ataupun kesesuaian legal lisensi secara independen.

Hanya laporan `review-astraiya-v2.md` ini yang dibuat; draft JSON/Markdown, laporan Terriya, dan spek koordinator tidak diubah. Tidak membuat berkas sementara.

**Kesimpulan: konten draft v2 pada SHA-256 yang disebut di atas lulus review independen 25/25. Lanjutkan gerbang implementasi dan QA sesuai spek; laporan ini bukan bukti publikasi.**
