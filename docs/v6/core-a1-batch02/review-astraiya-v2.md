# Review independen — Core A1 batch02, draft v2

Reviewer: Astraiya
Tanggal: 2026-12-07 (Asia/Jakarta)
Penulis materi: Sonnettia
Artefak: `Transfers/b18e7d11-4839-4531-a0aa-df4ab185344e/content-draft-v2.json`
SHA-256 terverifikasi: `24e74b978563f4e513d71a50f4ffe6cc5cca58db1d67307b6782cfe51b3e84d1`
Baseline yang dinyatakan: `a992d20cba05a97b5e57b6b55c3992c3edd69232`; versi v0.5.12 menurut handoff, tidak diverifikasi melalui repo.

**Keputusan: PASS — 25 pass, 0 revise. Tidak ada koreksi wajib pada konten usulan.** Persetujuan terikat pada hash ini dan satu sense pembelajaran tiap lemma. Ini kelulusan review independen konten, bukan kelulusan implementasi, SQL, atau publikasi.

## Metode dan pemeriksaan struktur

Membaca keempat spek kanonis `31-Kosakata-A1-Batch02/01-PRD.md` sampai `04-Test-Plan.md` dan menilai seluruh entri JSON sendiri. Penilaian awal tiap entri dibuat sebelum membaca laporan Terriya v2; laporan itu kemudian dipakai untuk membandingkan hasil, bukan menggantikan pemeriksaan. Titik khusus all/which/more/would diperiksa dengan rujukan publik yang dicatat di bawah.

`Get-FileHash -Algorithm SHA256` cocok dengan hash handoff. Pemeriksaan PowerShell `ConvertFrom-Json` menghasilkan 25 entri, 25 word unik, urutan from sampai see tepat sesuai daftar batch, band 26–50 berurutan, dan tidak ada arti/contoh/POS kosong. Properti proposed hanya `example`, `pos`, `translation_id`; definition_en disimpan pada preserve, bukan target perubahan. Ini pemeriksaan artefak, bukan pencocokan terhadap DB atau Git aktual.

## Keputusan per word

| Rank | Word | Keputusan | Alasan independen |
|---:|---|---|---|
| 26 | from | pass | `comes from the city` memberi titik asal kereta; sesuai dari dan preposition. Memilih asal tempat dari definisi EN yang juga mencakup waktu/tingkat tidak menimbulkan pertentangan. |
| 27 | by | pass | `Sit by me` permintaan alami untuk duduk dekat/di samping pembicara; by diikuti objek me dan berfungsi preposition. Tidak mencampur sense pelaku pasif atau sarana. |
| 28 | will | pass | Modal mendahului call bentuk dasar, tomorrow memperjelas waktu mendatang. Arti akan sesuai; tidak mengklaim semua will selalu bermakna masa depan. |
| 29 | or | pass | Dua minuman menjadi alternatif dalam pertanyaan yang jelas. Arti atau dan conjunction cocok; tidak ada kebutuhan menerangkan pilihan eksklusif sebagai aturan umum. |
| 30 | say | pass | `says hello to me` kolokasi alami untuk mengucapkan sapaan; says sesuai She dan ada di forms. Arti mengucapkan paling langsung sesuai sense. EN existing kurang idiomatis tetapi maksud komunikasi verbal tetap cocok; catatan terpisah di bawah. |
| 31 | go | pass | `go to school by bus` menunjukkan perjalanan ke tujuan. Go verba utama; by di contoh ini menyatakan sarana, tetapi tidak mengubah sense entri by rank27. |
| 32 | so | pass | Dingin menjadi alasan memakai mantel; so menghubungkan keadaan dengan akibat. Simple present dapat dibaca sebagai kebiasaan/kondisi umum; tidak wajib diubah ke progresif. |
| 33 | all | pass | Pada `is all wet`, all memodifikasi keadaan wet dan menyatakan sepenuhnya/menyeluruh, sesuai definisi EN completely/totally dan adverb. Ini bukan contoh all sebagai determiner di depan nomina atau pronoun semua orang. Ragam agak percakapan tetap wajar untuk materi awal. |
| 34 | if | pass | Klausa `If you are tired` memberi syarat bagi anjuran `sit here`. Conjunction dan jika selaras; imperative setelah klausa if sah dan menghindari struktur hipotetis yang lebih rumit. |
| 35 | one | pass | `one sister` secara eksplisit menyatakan jumlah satu, bukan pronoun pengganti nomina. Label number dapat diterima untuk bilangan kardinal dalam taksonomi pembelajaran ini. |
| 36 | would | pass | Pertanyaan `Would you open ...?` meminta lawan bicara melakukan tindakan dengan sopan. Would diikuti subjek lalu verba dasar; arti menerangkan fungsi, tidak memaksakan padanan akan atau andaikan. Please menguatkan konteks permintaan. |
| 37 | about | pass | `talk about our families` memberi topik pembicaraan; arti tentang dan preposition tepat. Tidak mencampur about sebagai perkiraan jumlah. |
| 38 | can | pass | `can swim` menyatakan kemampuan subjek; swim bentuk dasar setelah modal dan tanpa akhiran -s. Arti bisa/mampu sesuai, bukan kaleng atau izin. |
| 39 | which | pass | Which langsung mendahului bag sehingga determiner interogatif. Pertanyaan meminta pilihan/identitas tas dari kemungkinan yang tersedia, sesuai yang mana; tidak salah dilabeli pronoun mandiri. |
| 40 | there | pass | `over there` menunjukkan lokasi tas, sesuai di sana dan adverb. Tidak tercampur existential there seperti there is. |
| 41 | know | pass | `know your name` menyatakan pengetahuan informasi nama, sesuai tahu/mengetahui. Verba statif dalam simple present alami; bukan sense mengenal seseorang secara pribadi. |
| 42 | more | pass | More menentukan jumlah chairs, nomina jamak dapat dihitung. `need more chairs` meminta jumlah tambahan tanpa harus menyebut than; determiner dan arti lebih banyak konsisten. Tidak diperlakukan sebagai adverb pembentuk perbandingan adjective. |
| 43 | get | pass | Menerima surat dari teman sesuai get sebagai receive dan verb. Simple present dapat menggambarkan kebiasaan; tanpa penanda frekuensi agak minim konteks, tetapi gramatikal dan masuk akal. Saran opsional di bawah, bukan koreksi wajib. |
| 44 | who | pass | `Who is that man?` menanyakan identitas orang; pronoun interogatif dan siapa selaras. Tidak mencontohkan relative who atau kepunyaan whose yang ada di forms. EN existing dapat dipahami meski redaksinya tidak rapi. |
| 45 | like | pass | `like this song` menyatakan kesukaan, sesuai suka/menyukai dan verb. Tidak bercampur like sebagai preposition yang berarti seperti. |
| 46 | when | pass | When menanyakan waktu kegiatan makan siang, bukan menghubungkan dua klausa. Label adverb interogatif tepat; pertanyaan memakai do dan verba eat dengan benar. |
| 47 | think | pass | `think this book is good` memperkenalkan pendapat dengan klausa pelengkap; bagian mempunyai pendapat pada arti menjelaskan sense yang dipilih. Omit that alami dan tidak mengubah makna. |
| 48 | make | pass | Membuat kartu untuk guru merupakan penciptaan benda dari bahan/bagian, sesuai sense dan definisi EN. Bahan tidak harus disebut eksplisit agar contoh ini mendukung makna membuat. |
| 49 | time | pass | `have time for a short walk` menunjukkan waktu yang tersedia sebagai jumlah/durasi, sesuai noun dan konsep yang dapat diukur. Tidak mencampur time sebagai verba mengukur atau times sebagai berapa kali. |
| 50 | see | pass | `see a bird in the tree` contoh persepsi visual yang alami; ID melihat dan POS verb tepat. Frasa in the tree cocok untuk burung di antara cabang. EN existing memakai look at dan kurang presisi, tetapi usulan baru tidak mengajarkan kewajiban melihat dengan sengaja. |

## Konsistensi, catatan EN, dan tindak lanjut

Tidak ada perluasan sense yang mengharuskan perubahan EN. Penjelasan function words cukup konkret, dan POS dinilai pada penggunaan dalam contoh, bukan untuk seluruh lemma/forms. Kalimat pendek dengan contoh sehari-hari membantu pemula; penilaian ini bukan audit CEFR setiap unsur kalimat.

**Catatan EN untuk keputusan terpisah, bukan syarat revisi batch02:**

- `say`: “to use words to tell a message” dapat dipahami tetapi kolokasi tell a message kurang idiomatis. ID dan contoh baru sudah benar untuk mengucapkan sapaan.
- `who`: “what or which person or people, to ask about, talking about” merupakan fragmen yang kurang jelas susunannya; contoh dan ID baru memberi fungsi tanya yang jelas.
- `see`: “to use your eyes to look at something” mendekatkan see pada tindakan look at yang disengaja. Sense persepsi visual tetap dapat dikenali, dan contoh baru tidak memaksa pembacaan melihat dengan sengaja.

Ketiganya dilaporkan sesuai PRD, tanpa mengubah definition_en atau menganggapnya sudah diperbaiki. Penilaian konten usulan lulus karena tidak meneruskan kesalahan tersebut sebagai penjelasan baru yang keliru; keputusan perubahan EN tetap terpisah.

**Saran opsional:** get dapat diberi penanda kebiasaan, misalnya “I get a letter from my friend every month.” Ini memperjelas pembacaan simple present untuk pemula, tetapi menambah panjang contoh dan tidak wajib diterapkan. Persetujuan ini tetap untuk kalimat asli pada hash yang ditinjau; perubahan setelahnya perlu dipetakan ke review baru.

Forms existing tidak disahkan sebagai bentuk yang selalu berbagi POS/sense: wills/willed/willing bukan infleksi modal will, cans/canned/canning bukan infleksi modal can, dan timed/timing tidak dicakup sense noun time. Demikian pula forms informal serta sayings/thoughts/whose tidak memperluas arti pembelajaran yang disetujui. Data itu tetap berada di preserve sesuai batas fase; penyelesaian homograf/forms berada di luar review ini.

Metadata memuat atribusi NGSL 1.2, Browne/Culligan/Phillips, URL, CC BY-SA 4.0, dan pernyataan materi baru sebagai adaptasi orisinal Sonnettia. Orisinalitas merupakan pernyataan penulis yang tidak diaudit menyeluruh; tidak ada klaim independen bebas kemiripan atau kepatuhan legal lisensi. Metadata juga menegaskan band A1 aplikasi bukan CEFR tervalidasi.

Semua field review pada JSON masih pending dan status masih draft-review-only. File draft tidak diubah. Laporan ini menjadi bukti review independen terikat hash; bukti Terriya yang terlampir menyebut hash sama. Pelaksana perlu mengaitkan kedua keputusan pada gerbang penerapan sesuai spek, bukan menganggap pending sebagai izin publikasi.

## Rujukan pemeriksaan terarah

Diperiksa 2026-12-07; tidak menyalin contoh/definisi sumber ke draft.

- [British Council — will and would](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/will-would): badan halaman terbaca, bagian Promises, offers and requests serta Expressions with would mendukung pertanyaan Would you untuk permintaan dan penggunaan would untuk kesopanan. Tidak menyimpulkan semua would bermakna permintaan.
- [Cambridge — all](https://dictionary.cambridge.org/us/dictionary/english/all): hasil pencarian yang terbaca menyatakan all dapat menjadi adverb untuk completely/extremely dalam ragam informal. Mendukung POS dan sense terpilih, bukan semua penggunaan all.
- [Cambridge — Which](https://dictionary.cambridge.org/grammar/british-grammar/which%3A): hasil pencarian terbaca menyebut fungsi determiner dan interrogative pronoun dalam pertanyaan. Analisis which bag sebagai determiner juga didasarkan pada posisi langsung sebelum nomina.
- [Collins — more](https://www.collinsdictionary.com/dictionary/english/more): hasil pencarian terbaca memuat label determiner dan makna tambahan. Mendukung analisis more chairs sebagai jumlah tambahan.

Pembukaan halaman penuh Cambridge all/more/which melalui alat web gagal; tidak diklaim dibaca penuh. Hasil pencarian Cambridge/Collins menjadi bukti pendukung terbatas, sedangkan pemeriksaan semua contoh tetap penilaian editorial independen. Tidak ada login atau percobaan melewati pemeriksaan keamanan.

## Batas pemeriksaan dan berkas yang ditulis

Tidak membaca atau mengubah repo/DB, tidak memverifikasi rank atau expected values terhadap data aktual, tidak menguji SQL/UI/Lab/SRS, tidak mengubah batch01, dan tidak menerbitkan/mengimpor apa pun. Tidak memakai akun, login, takeover, email, atau AI berbayar tambahan. Baseline SHA hanya cocok dengan metadata handoff; penerapan tetap memerlukan pemeriksaan baseline oleh pelaksana/koordinator.

Hanya `review-astraiya-v2.md` ini dibuat. Draft JSON/Markdown, laporan Terriya, dan empat spek tidak diubah; tidak ada berkas sementara.

**Kesimpulan: PASS 25/25 untuk konten draft v2 pada hash di atas; tidak ada revisi wajib sebelum tahap implementasi dan QA sesuai spek.**
