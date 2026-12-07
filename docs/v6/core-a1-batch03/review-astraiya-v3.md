# Review independen — Core A1 batch03, draft v3

Reviewer: Astraiya
Tanggal: 2026-12-07 (Asia/Jakarta)
Penulis konten: Sonnettia
Artefak: `hasil/core-a1-batch03-qa/draft-v3.json`
SHA-256 terverifikasi: `a34db44238307e2952a4c25f4cdbce906a8ee7ffd6ed99e36bf26e308e31f1ff`
Baseline yang dinyatakan draft: `80527f9282ec976c01a2daadff1d4616529111d9`; v0.5.13 menurut PRD, tidak diperiksa ke Git.

**Keputusan konten: PASS — 25 pass, 0 revise. Tidak ada revisi konten wajib.** Keputusan berlaku untuk hash di atas dan sense pembelajaran terbatas setiap entri. Kelulusan konten tidak membuktikan persetujuan pengguna, kelulusan implementasi, atau izin publikasi.

## Dasar dan metode

Membaca draft JSON penuh dan spek kanonis `32-Kosakata-A1-Batch03/01-PRD.md` sampai `05-Adendum-EN-could.md`. Penilaian awal seluruh entri dilakukan sendiri sebelum membaca laporan Terriya v3; laporan tersebut kemudian dipakai untuk pembandingan. Konstruksi khusus ditelaah berdasarkan fungsi kata dalam contoh, dengan rujukan pendukung di bawah.

Hash diperiksa memakai `Get-FileHash -Algorithm SHA256`. Pemeriksaan struktur memakai PowerShell `ConvertFrom-Json`: 25 entri, 25 word unik, band 51–75 berurutan, tanpa arti/contoh/POS kosong. Urutan word sama dengan snapshot lokal `hasil/core-a1-batch03-prep/baseline-core-words-51-75.json` dan daftar target PRD.

Perbandingan per word terhadap snapshot lokal itu menghasilkan **0 mismatch** untuk band, cefr_estimate, forms, theme, semua expected fields, dan EN yang berada di preserve. Hanya up/some/could memiliki proposed.definition_en; EN22 lainnya sama dengan snapshot. Snapshot tersebut bukan pembacaan DB terbaru dan bukan bukti provenance atau keadaan produksi saat ini. Batch01–02 tidak dibaca/diuji.

## Keputusan per entri

| rank | word | pass/revise | alasan |
|---:|---|---|---|
| 51 | what | pass | What berdiri tanpa nomina pengikut dan menanyakan isi tas, sehingga pronoun interogatif tepat. Arti apa dan EN yang meminta informasi selaras; bukan what sebagai determiner. |
| 52 | up | pass | Dalam `The bird flies up`, up menunjukkan arah gerak lebih tinggi dan tidak memiliki komplemen nomina. Adverb, ID ke atas, dan EN baru toward a higher position konsisten; tidak mengajarkan verb menaikkan. |
| 53 | some | pass | Some langsung menentukan water yang tidak dapat dihitung. Arti sejumlah dan EN an amount or number that is not stated exactly sesuai jumlah air yang belum ditentukan; tidak dipaksa berarti beberapa benda diskret atau orang tak dikenal. |
| 54 | other | pass | `My other shoe` menyatakan sepatu lain dalam pasangan/konteks sepatu yang sudah dipahami. Other berfungsi determiner dan singular shoe memiliki my sebagai penentu tambahan yang diperlukan; tidak salah memakai other shoe sendirian. |
| 55 | out | pass | `let the cat out` konstruksi alami yang membiarkan kucing bergerak ke luar. Out adverb arah, bukan preposition out of atau verb mengungkap identitas. Pintu yang dibuka memberi konteks gerak yang jelas. |
| 56 | good | pass | Good menerangkan kualitas book sebagai adjective. Arti baik/bermutu tinggi dan contoh cocok; excellent pada EN existing lebih kuat daripada good biasa tetapi tidak menimbulkan kebutuhan mengubah sense/EN dalam batch ini. |
| 57 | people | pass | Many people memakai nomina jamak dan live tanpa -s; ID orang-orang serta plural noun tepat. Tidak mengajarkan people sebagai bangsa atau verb mendiami yang juga tercermin dalam forms existing. |
| 58 | year | pass | A year nomina tunggal yang sesuai periode 12 bulan; contoh menyatakan hubungan tersebut dengan benar. EN, ID, sense dan POS sejalan. |
| 59 | take | pass | `take this bag home` meminta membawa tas ke rumah, cocok sense mengambil lalu membawa pergi. Home dipakai sebagai tujuan tanpa to secara alami; tidak tercampur take bermakna membutuhkan waktu. |
| 60 | no | pass | No langsung mendahului milk untuk menunjukkan ketiadaan susu. Determiner dan arti tidak ada cocok; there is benar untuk milk yang tidak dapat dihitung. Bukan no sebagai jawaban mandiri. |
| 61 | well | pass | Well memodifikasi sings sebagai cara melakukan kegiatan dengan baik. Adverb tepat dan dibedakan dari good yang memodifikasi nomina pada rank56; bukan well untuk kesehatan atau sumur. |
| 62 | because | pass | Klausa `I am thirsty` memberi alasan untuk minum air. Conjunction dan karena konsisten; tidak mengajarkan because of sebelum klausa penuh. |
| 63 | very | pass | Very menguatkan adjective cold yang dapat bertingkat; ID sangat dan adverb tepat. EN existing ringkas/umum, tetapi masih menyampaikan tingkat yang besar dan tidak bertentangan dengan contoh. |
| 64 | just | pass | Posisi just tepat sebelum one apple memberi batas jumlah satu. ID hanya cocok dengan sense only pada EN, bukan bagian a short time ago. Tidak keliru menafsirkan just sebagai waktu baru saja. |
| 65 | come | pass | `Come here ... with me` secara eksplisit mengarah ke lokasi pembicara. Verb datang dan ID sesuai; koordinasi dua imperative alami. |
| 66 | could | pass | `When I was six, I could swim` menyatakan keterampilan umum pada usia lampau, bukan keberhasilan satu kejadian atau kemungkinan sekarang. Could diikuti swim bentuk dasar; ID, modal verb, dan EN baru tepat `used to express an ability in the past` selaras. |
| 67 | work | pass | `goes to work` memakai work sebagai nomina kegiatan/pekerjaan dalam ungkapan alami pergi bekerja. ID pekerjaan berbayar sesuai EN; konteks cukup wajar meskipun contoh tidak menyebut gaji. Tidak menggunakan artikel a atau mengajarkan work sebagai verb. |
| 68 | use | pass | `use a pen to write my name` menunjukkan alat dan tujuan pemakaian secara eksplisit. Verb menggunakan, ID, dan EN konsisten; to write konstruksi tujuan yang sah. |
| 69 | than | pass | Bigger adalah comparative dan `my bag` frasa nomina pembanding setelah than. Label preposition dapat dipakai untuk konstruksi ini sesuai spek; tidak digeneralisasi ke semua analisis than atau klausa lengkap. Pengulangan bag membantu pemula dan tetap alami. |
| 70 | now | pass | Now menentukan waktu keadaan berada di rumah saat ini, sesuai adverb dan sekarang. Are cocok dengan We; tidak mencampur now sebagai penanda wacana. |
| 71 | then | pass | Kalimat pertama memberi antecedent waktu eksplisit pada 2020/usia enam; then pada kalimat kedua merujuk saat itu. Was/lived konsisten lampau. Dua kalimat diperlukan agar then tidak disalahartikan lalu/berikutnya. |
| 72 | also | pass | `a bike and also a car` menambahkan kepemilikan mobil pada sepeda, sehingga juga dan adverb sesuai. Posisi sebelum frasa tambahan sah; also tidak wajib ditempatkan sebelum has. |
| 73 | into | pass | `runs into the room` menunjukkan perpindahan memasuki ruangan, sesuai preposition ke dalam. Dibedakan dari in sebagai posisi; bukan idiom bertemu tanpa sengaja atau menabrak. |
| 74 | only | pass | `only two pencils` membatasi jumlah pensil secara jelas karena only langsung mendahului kuantitas. Arti hanya dan POS adverb selaras; tidak menempatkan fokus pada orang yang memiliki atau kegiatan memiliki. |
| 75 | look | pass | Imperative `Look at the red bird` mengarahkan perhatian visual dengan konstruksi look at yang benar. ID secara eksplisit menyebut pengarahan pandangan, sesuai EN dan verb; tidak disamakan sepenuhnya dengan persepsi see tanpa kesengajaan. |

## Keselarasan dan batas sense/forms

Semua contoh gramatikal dan cukup singkat untuk fungsi yang dipilih. Infleksi flies/sings/goes/runs/has dan was/lived benar; bentuk dasar setelah could tepat. Kewajaran bahasa dan kejelasan pemula dinilai secara editorial, bukan sertifikasi penutur asli atau audit CEFR setiap kata/struktur.

- Some menerima nomina tidak dapat dihitung; ID sejumlah menghindari kesan bahwa some selalu beberapa benda terhitung.
- Just dan only sama-sama membatasi kuantitas pada contoh masing-masing; kesamaan terjemahan tidak berarti semua sense keduanya sama.
- Up/out/into konsisten arah gerak yang berbeda. Well dan good dibedakan melalui fungsi adverb/adjective.
- Then memiliki konteks waktu eksplisit; now menunjuk saat ini. Tahun 2020 merupakan bagian contoh rekaan, bukan data pengguna.
- Taksonomi traditional learner grammar untuk adverb/determiner/preposition dipakai sesuai spek. Analisis linguistik alternatif tidak membuat contoh than + NP salah.
- Forms dipertahankan sebagai data existing, bukan sinonim atau bentuk yang selalu berbagi POS/sense. Ups/upped/upping, outed/outing, peopled/peopling, wells/welled, worked/working dan coulda tidak mendapat pengesahan sebagai infleksi dari sense yang diajarkan. Tidak ada perluasan arti/POS ke semua forms.

Nuansa EN good (excellent lebih kuat) dan redaksi very yang umum dapat dicatat untuk perbaikan EN terpisah. Tidak ada permintaan revisi wajib: arti/contoh baru benar dan keduanya tidak termasuk pengecualian EN batch ini.

## Status persetujuan could dan gerbang penerapan

Sonnettia menyampaikan persetujuan pengguna “Setuju, perbaiki” melalui Cloud, pesan `5f7f24f0`. **Persetujuan itu tidak diverifikasi secara independen di review ini.** File `05-Adendum-EN-could.md` yang dibaca masih berstatus usulan menunggu persetujuan, belum diterapkan. Ini ketidaksinkronan dokumentasi, bukan alasan menolak ketepatan bahasa pada could.

Review menilai isi usulan adendum dan EN baru could sesuai secara editorial. Tidak menyatakan status dokumen usulan sudah berubah menjadi disetujui. Sebelum penerapan, koordinator/pelaksana perlu mengaitkan bukti persetujuan nyata dan membereskan status keputusan; laporan ini tidak menggantikan bukti tersebut dan tidak memberi izin menulis DB. Spek tidak diubah oleh reviewer.

PRD/arsitektur/test plan lama masih menyebut up/some dan EN23, sedangkan adendum mengusulkan up/some/could dan EN22. Draft v3 konsisten dengan isi adendum. Generator/forward/reverse/tes harus mengikuti keputusan final koordinator, termasuk expected EN could; hal tersebut belum diuji dalam review konten ini.

Laporan Terriya v3 mencantumkan hash sama dan 25 pass. JSON tetap draft-review-only dengan language/independent pending; reviewer tidak mengubahnya diam-diam. Bukti kedua reviewer harus dikaitkan pada gerbang penerapan oleh pelaksana.

## Rujukan pendukung terarah

Diperiksa pada 2026-12-07 melalui isi hasil pencarian yang terbaca; tidak mengklaim semua halaman dibuka penuh dan tidak memindahkan contoh sumber ke draft.

- [British Council — Past ability](https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/past-ability): bagian General ability membedakan keterampilan umum lampau dari keberhasilan pada satu kesempatan. Mendukung analisis could swim pada rentang usia. Label B1–B2 halaman sumber bukan penetapan level untuk entri aplikasi.
- [British Council — Ability](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/ability): bagian beginner memuat can/could untuk kemampuan kini/lampau. Mendukung fungsi modal, bukan validasi CEFR batch.
- [Cambridge — Some](https://dictionary.cambridge.org/grammar/british-grammar/some): fungsi determiner/pronoun dan pemakaian dengan nomina tidak dapat dihitung mendukung analisis some water.
- [Cambridge — Up](https://dictionary.cambridge.org/dictionary/english/up): sense adverb higher mendukung arah ke posisi lebih tinggi.
- [Cambridge — Than](https://dictionary.cambridge.org/dictionary/english/than?topic=connecting-words-which-express-a-contrast): label preposition/conjunction mendukung kemungkinan klasifikasi; pilihan preposition di draft ditentukan oleh komplemen NP my bag sesuai spek.
- [Cambridge — Only](https://dictionary.cambridge.org/grammar/british-grammar/only): fungsi adverb dapat membatasi jumlah dan posisinya bergantung fokus; mendukung pembatasan pada two pencils.

## Atribusi, batas pemeriksaan, dan berkas

Metadata mencatat NGSL 1.2, Browne/Culligan/Phillips, URL sumber, CC BY-SA 4.0 dan adaptasi baru Sonnettia. Orisinalitas adalah pernyataan penulis: tidak dilakukan audit kemiripan menyeluruh atau pemeriksaan legal lisensi independen. Band aplikasi A1 bukan CEFR tervalidasi; tidak ada klaim validasi baru.

Tidak mengubah draft/kode/DB/spek/batch sebelumnya, tidak menjalankan import/SQL/publikasi, tidak memakai login/akun/takeover/email/AI berbayar tambahan. Repo, implementasi, produksi, perlindungan field saat patch, serta baseline DB terbaru tidak diuji. Perbandingan baseline hanya terhadap berkas snapshot lokal yang disebut di atas.

Hanya laporan `review-astraiya-v3.md` ini dibuat. Tidak membuat berkas sementara.

**Kesimpulan: konten v3 lulus review independen 25/25 pada hash yang disebut; 0 revisi wajib. Verifikasi persetujuan dan penerapan tetap gerbang terpisah milik koordinator/pelaksana.**
