# QA S2 — lembar audit sumber "Bunyi Bahasa" (Terriya)

Pemeriksa: Astraiya, 2026-12-06. Objek: `hasil\bunyi-bahasa.md`, materi di `sumber-main\bunyi-bahasa\` (hanya pelajaran 02 dibaca untuk dua temuan koreksi), spek `00-Spek-Audit-Sumber.md`. Lembar dan materi tidak diubah; repo dan database tidak disentuh. Tanpa login. Semua 22 URL unik di lembar dibuka (browser untuk HTML dan tampilan PDF, curl + `pdftotext` untuk PDF yang bisa diunduh). Tidak ada pemeriksaan keamanan yang dilewati; tidak ada yang muncul.

## Kesimpulan: **BELUM SIAP DITERAPKAN** (3 perbaikan P1, semuanya kecil)

Kualitas pemilihan sumber baik: 9 kemunculan tingkat A semuanya nyata, 22 URL ditemukan, kutipan inti benar, dan kedua temuan koreksi didukung. Namun dua URL tidak bisa dibuka hari ini dan satu temuan koreksi bersandar pada sumber yang lemah. Setelah P1 diperbaiki, lembar layak diterapkan tanpa QA ulang penuh (cukup cek 3 URL).

## Ringkasan per butir

| Butir | Hasil |
|---|---|
| 1. URL teachingenglish.org.uk dan BC dibuka di browser, judul/canonical cocok | **Sebagian gagal**: 8 dari 9 URL teachingenglish terbuka dan cocok; **1 URL 404** (TKT PDF). Tidak ada URL `learnenglish.britishcouncil.org` di lembar ini. |
| 2. Sampel ≥30%, bagian di note terbaca terbuka, termasuk tingkat A | **Lulus dengan catatan**: 21 dari 22 URL (95%) diperiksa klaimnya; 9 kemunculan A dibuka: 7 terbaca isinya, 1 hanya extract (Lorenz, 2 kemunculan), 1 URL host mati (JBIPA; isi terbaca lewat host baru). |
| 3. Dua temuan koreksi pelajaran 02 | **Lulus**: kutipan akurat, lokasi benar; satu sumber pendukung perlu diganti (P1-3). |
| 4. Aturan bagian 4 dan format | **Lulus**: ≥2 sumber A/B per berkas, 0 Wikipedia, 0 sumber terlarang, format bersih. Dua catatan: status `ok` pada JBIPA (URL mati) dan Lorenz hanya extract. |

## 1. URL dan judul

Metode: dibuka di browser; dibaca `h1`, `<title>`, `link rel=canonical`.

| # | URL (disingkat) | Hasil | Judul halaman vs judul di sources |
|---|---|---|---|
| 1 | teachingenglish `.../sites/teacheng/files/OSE_TKT_Practice%20Part1.pdf` | **404 "Page not found"** (halaman galat situs, dibuka di browser) | Tidak ada judul; lembar memberi `perlu-cek` tetapi note menggambarkan isi ("answer key Stage 1") |
| 2 | `.../teaching-knowledge-database/n-p/phonemes` | Ada | h1 "Phonemes" = cocok |
| 3 | `.../teaching-knowledge-database/c/allophone` | Ada | "Allophone" = cocok |
| 4 | `.../teaching-knowledge-database/q-s/schwa` | Ada | "Schwa" = cocok |
| 5 | `.../knowing-subject/rhythm` | Ada | h1 "Rhythm" (tab: "Article: Rhythm in pronunciation") = cocok |
| 6 | `.../assessing-learning/evaluating-speaking-part-1` | Ada | h1 "Evaluating speaking: Part 1" (lembar: "— Part 1") = cocok |
| 7 | `.../teaching-resources/teaching-secondary/activities/beginner-a1/voiced-and-unvoiced-consonants` | Ada | "Voiced and unvoiced consonants" = cocok |
| 8 | `.../sites/teacheng/files/PhonemicCharts.pdf` | Ada, 1 halaman, "English for Adults", bagan 12 monoftong + 8 diftong + konsonan | Judul berkas "PhonemicCharts"; cocok dengan "English phonemic chart" |
| 9 | `.../teaching-knowledge-database/d-h/minimal-pair` (temuan 1) | Ada | "Minimal pair" = cocok |

Semua canonical teachingenglish sama dengan URL di lembar, tanpa `?page=` atau `#page=`.

Pengecekan non-British Council (diminta untuk sampel A):

| URL | Hasil |
|---|---|
| Cambridge phonetics help | Ada; h1 "Pronunciation symbols"; Vowels, Consonants, Stress and syllable division, simbol diftong (eɪ, aɪ, aʊ, əʊ) dan label UK/US ada. |
| Poetry Foundation × 7 | Semua ada; judul tab = nama istilah; canonical memakai huruf kecil (`/Alliteration` ↔ `/alliteration`) tetapi tetap terbuka. |
| IPA chart 2015 (PDF) | Ada; judul "THE INTERNATIONAL PHONETIC ALPHABET (revised to 2015)"; tabel Consonants (Pulmonic), Vowels, Suprasegmentals terbaca di tampilan PDF. |
| McCully excerpt (assets.cambridge.org) | Ada, 200, PDF; teks terbaca. |
| Rug.nl (Broeders & Gussenhoven) | Ada; "10.1.1 Initial and final devoicing". |
| Cambridge Aspire (Lorenz) bab 12 dan 13 | Ada; terbuka hanya halaman bab: judul, "pp. 161-171" / "pp. 172-182", penulis, dan satu paragraf extract. |
| **JBIPA** `ojs.badanbahasa.kemdikbud.go.id/...` | **Host tidak ada** (NXDOMAIN dari jaringan ini dan dari browser: `ERR_NAME_NOT_RESOLVED`). Isi **dapat dibuka** di host baru yang sama jalurnya: `https://ojs.badanbahasa.kemendikdasmen.go.id/jurnal/index.php/bipa/article/download/6096/2064` (200, `application/pdf`, 12–22 hlm.). DOI `10.26499/jbipa.v5i1.6096` yang tercetak di PDF **404** di doi.org hari ini. |

## 2. Sampel dukungan klaim

| Sumber | Bagian di note | Bukti yang saya baca | Hasil |
|---|---|---|---|
| Phonemes | definisi dan contoh perubahan fonem; Example, In the classroom | "change the l sound in 'lack' to a b and the word changes to 'back'"; contoh e/i, j/sh; bagian "In the classroom" | Lulus |
| Allophone | /l/ pada love dan wool | "The /l/ sound is pronounced differently in 'love' and in 'wool'" | Lulus |
| Schwa | /ə/ tak bertekanan, banana | "unstressed vowel sound… 'banana'… other two syllables are schwa" | Lulus |
| Voiced and unvoiced consonants | pasangan van/fan, gin/chin | Tabel pasangan ada, dengan Ben/pen, do/to, gone/con, zoo/Sue | Lulus |
| English phonemic chart | monoftong dan diftong, halaman 1 | Satu halaman, lingkaran berwarna per fonem | Lulus (bagan saja, tanpa penjelasan) |
| Rhythm | connected speech, bentuk lemah, elision, linking, assimilation, hubungan tekanan–ritme | "Elision (losing sounds) Linking… Assimilation… schwa… weak forms… stress-timed" | Lulus |
| Evaluating speaking — Part 1 | Phonological features of speech | Bagian itu ada; stress, rhythm, intonation disebut. Artikel tentang penilaian ujaran, bukan tentang pelafalan | Lulus, tetapi relevansi lemah (sudah `perlu-cek`) |
| IPA chart 2015 | Consonants (Pulmonic), Vowels, Suprasegmentals | Terbaca di tampilan PDF | Lulus |
| McCully, *The Sound Structure of English* (extract) | Bab 1, pp. 1-2: fonetik vs fonologi, tulisan vs bunyi; "tidak mencakup aspirasi /p/" | Fonetik vs fonologi ada di halaman 1 teks. Tulisan vs bunyi ("writing systems usually begin… speech is the primary medium") ada di sekitar **halaman 3**, bukan 1–2. **Aspirasi pin/spin juga ada di cuplikan** (§1.6, sekitar halaman 10: "the `p' of pin… rapid explosive release of air") | Lulus, tetapi note keliru dua hal (P2-1) |
| JBIPA (Lantika dan Cholsy, JBIPA 5(1), 2023) | hlm. 14: 10 bunyi vokal, enam fonem; inventaris konsonan | Dibaca di PDF, **halaman cetak 14**: "Bahasa Indonesia memiliki 10 vokal… Alwi dkk. (2014)… enam fonem vokal… 22 konsonan". Judul PDF = judul di lembar | Lulus isi; URL perlu diperbarui (P1-2) |
| Rug.nl, Initial and final devoicing | contoh lenis akhir dan durasi vokal | "syllable-final stops in lob, said, stag… are all finally devoiced"; "duration of the preceding voiced portion… twice as long before a lenis obstruent" | Lulus (American English) |
| Cambridge help | bagian Vowels, Consonants, UK/US, diftong | Semua ada | Lulus |
| Lorenz, bab 12 dan 13 | "hanya extract penerbit yang dibaca" | Terbuka hanya paragraf pengantar: ritme = pola suku kata bertekanan/tak bertekanan dalam *intonation phrase*; intonasi = melodi dengan "tone" jatuh atau naik. Isi bab berbayar | Lulus **pada tingkat extract**; note jujur (P2-2) |
| Poetry Foundation × 7 | definisi istilah | Alliteration "repetition of initial stressed, consonant sounds…"; Assonance "repetition of vowel sounds"; Consonance; Rhyme (rima akhir dan **internal rhyme** ada); Onomatopoeia "buzz, whack, clang"; Rhythm "intervals between stressed syllables"; The Raven bait pertama dan ketiga ada | Lulus |
| Cambridge pronunciation: *choose* | /tʃuːz/ (temuan 1) | "UK/tʃuːz/ US/tʃuːz/; /tʃ/ as in cheese; /uː/ as in blue; /z/ as in zoo" | Lulus |

## 3. Dua temuan koreksi (pelajaran 02)

| # | Kutipan sumber | Lokasi di pelajaran | Usulan | Keputusan |
|---|---|---|---|---|
| 1 Pasangan minimal | **Akurat.** BC: "Minimal pairs are pairs of words that only have one sound different" (contoh *but/bat*). Cambridge: *choose* /tʃuːz/. Transkripsi *shoes* pada **Macmillan English World 2 PDF**: tidak dapat saya baca (huruf fonetik tidak terekstrak) dan kata *shoes* ada di **halaman 1 dari 5** daftar kosakata Ceko, bukan "hlm. 2". Pada Cambridge, halaman `/pronunciation/english/shoes` **404**; `/pronunciation/english/shoe` ada: /ʃuː/. | Benar: "Contoh dan pembahasan" ("Pasangan ini hampir minimal…", baris 77) | Isi usulan benar: *choose* dan *shoes* **adalah** pasangan minimal (hanya /tʃ/ vs /ʃ/, vokal dan akhir sama). Ganti "hampir minimal" menjadi "pasangan minimal". | **Setuju**; ganti sumber Macmillan (P1-3). |
| 2 Bunyi akhir | **Akurat.** Rug.nl: "The syllable-final stops in lob, said, stag, lobster, dogfood and magpie are all finally devoiced"; perbedaan utama pada durasi vokal sebelumnya (lenis kira-kira dua kali lebih panjang). Catatan: sumber ini tentang American English. | Benar: "Konsonan akhir bersuara" (baris 57: "berakhir dengan konsonan bersuara yang jelas… pertahankan getaran") dan penjelasan soal (baris 96) | Masuk akal untuk A2: jangan menyuruh mempertahankan getaran penuh; fokus pada durasi vokal sebelumnya dan jangan menghilangkan bunyi akhir. Usulan Terriya sudah menyebut "bukan getaran wajib" dan "tidak semua aksen sama". | **Setuju**. |

Tidak ada temuan yang saya tolak. Dua temuan lain diumumkan "perlu sumber" (aspirasi, klaim kesulitan penutur Indonesia, "abad terdengar seperti abat") tetap terbuka dan memang belum bersumber; saya tidak mengisinya.

## 4. Aturan spek bagian 4 dan format

| Aturan | Hasil | Bukti |
|---|---|---|
| ≥2 sumber A/B per berkas, Wikipedia 0 | **Lulus** | 01: 4, 02: 5, 03: 5, 04: 3, 05: 9, `_subject`: 3; Wikipedia 0. A/B/C pada ringkasan (9/20/0) cocok dengan hitungan saya: A = McCully, IPA, JBIPA, rug.nl, Lorenz ×2 (di 04 dan 05), dan IPA/JBIPA yang muncul ulang di 03 dan `_subject`. |
| Tidak ada sumber terlarang | **Lulus** | Tidak ada blog/forum/kursus komersial/AI. Catatan: bab Lorenz penuh berbayar (lihat P2-2). |
| Setiap sumber utama punya `note` ke bagian spesifik | **Lulus** | 29 note, satu per baris sumber. |
| Format dan parser | **Lulus** | 6 blok, 29 baris; semua tiga kolom; URL `https?://` ≤300 karakter, judul ≤200; tidak ada `?page=`, `#page=`, atau kutip; status 23 `ok` dan 6 `perlu-cek`. **Semua note ≤300 karakter** (uji dengan skrip). Saya tidak menjalankan `parseSourceLines`; Terriya melaporkan 29 baris terbaca dan itu konsisten dengan pembacaan saya. |
| Status `ok` hanya bila tautan aktif dan isi cocok dicek | **2 pengecualian** | JBIPA (URL mati; isi benar di host baru) dan TKT PDF (404, sudah `perlu-cek` tetapi note menggambarkan isi). |
| Judul sumber cocok judul halaman | **Lulus** | Perbedaan hanya titik dua → tanda pisah ("The Sound Structure of English: An Introduction"; "Initial and final devoicing – An Introduction…"). JBIPA: judul di PDF sama dengan lembar; halaman OJS memakai variasi judul ("Interferensi fonologis pada tuturan…"). |

## Daftar perbaikan

**Prioritas 1 (sebelum diterapkan)**

1. **TKT PDF 404.** `https://www.teachingenglish.org.uk/sites/teacheng/files/OSE_TKT_Practice%20Part1.pdf` kini "Page not found". Hapus dari pelajaran 01, atau ganti URL yang terbuka dan bacalah ulang; hapus kalimat note yang mengaku isi "answer key Stage 1". Pelajaran 01 tetap punya ≥2 sumber A/B tanpanya (Phonemes, Allophone, McCully).
2. **JBIPA URL mati.** Ganti host `ojs.badanbahasa.kemdikbud.go.id` menjadi `ojs.badanbahasa.kemendikdasmen.go.id` (jalur sama, 200, PDF). Berlaku di pelajaran 02 dan 03. Jangan memakai DOI di PDF (404 hari ini). Perlu diverifikasi lagi oleh Terriya bahwa host baru stabil sebelum status `ok`.
3. **Sumber Macmillan temuan 1.** Daftar kosakata Ceko (halaman 1 dari 5, bukan "hlm. 2") bukan sumber yang layak untuk transkripsi *shoes*. Ganti dengan halaman Cambridge `/pronunciation/english/shoe` (/ʃuː/, tambah /z/ untuk bentuk jamak) atau kamus pembelajar lain yang terbuka, dan ganti kata "hampir minimal" menjadi "pasangan minimal".

**Prioritas 2 (sebaiknya)**

1. Perbaiki note McCully: bagian fonetik vs fonologi ada di hlm. 1; tulisan vs bunyi di sekitar hlm. 3 (bukan 1–2); **pin/spin dan aspirasi ada di cuplikan** (§1.6, sekitar hlm. 10), jadi pernyataan "belum mencakup contoh aspirasi /p/" dan paragraf "Perlu sumber tambahan… pin/spin" dapat dihapus. Nomor halaman cuplikan saya perkirakan dari tanda halaman; Terriya mohon konfirmasi.
2. Tandai Lorenz (bab 12 dan 13) sebagai "hanya extract terbuka; isi bab berbayar". Dua sumber ini kini menopang satu-satunya A di pelajaran 04 dan 05; klaim spesifik tentang ritme dan intonasi di sana hanya terbukti pada tingkat definisi umum. Pertimbangkan satu sumber A terbuka tambahan pada tahap berikutnya.
3. Evaluating speaking — Part 1 (04, 05): relevansi lemah (artikel tentang penilaian). Pertahankan sebagai `perlu-cek` atau ganti dengan satu halaman BC tentang tekanan kata dan ritme.
4. Rug.nl (American English) menjadi dasar temuan 2: sebut aksen dalam note agar tidak dianggap berlaku bagi semua aksen.

**Prioritas 3 (saran kecil)**

- Tambahkan "(extract)" atau "(bagan)" pada judul sumber yang hanya menyediakan potongan.
- Judul sumber dengan titik dua yang diganti tanda pisah: pertahankan seperti sekarang.

## Yang tidak saya periksa

- Isi bab Lorenz di luar extract (berbayar); transkripsi *shoes* di Macmillan (huruf fonetik tidak terekstrak); setiap kalimat materi, kuis, dan soal.
- Klaim lintas bahasa Indonesia–Inggris (kesulitan penutur Indonesia, "abad→abat", gugus konsonan): sudah ditandai belum bersumber oleh Terriya; tidak ada rujukan yang saya cari.
- `parseSourceLines` tidak dijalankan.
- Pelajaran selain 02 hanya dibaca bila perlu untuk lokasi; QA substansi soal berada di luar S2.

---

# QA ulang — Astraiya, 2026-12-06 (revisi Terriya)

Objek: `bunyi-bahasa.md` setelah bagian "Revisi setelah QA" (versi 18:12). Hanya P1 1–3, P2, dan tiga URL baru. Lembar dan materi tidak diubah; repo dan database tidak disentuh.

## Kesimpulan: **SIAP DITERAPKAN**

Ketiga P1 dan keempat P2 ditangani; tidak ada penghalang baru. Penandaan "perlu verifikasi" untuk *shoes* saya nilai **cukup jujur** dan tidak mengubah kelayakan (alasan di bawah). Satu saran opsional untuk menutup bukti sepenuhnya.

## Status butir

| Butir | Status | Bukti |
|---|---|---|
| P1-1 TKT PDF 404 | **Tertutup** | Sumber dan note TKT sudah tidak ada di blok mana pun (uji skrip: tidak ada `OSE_TKT`). Pelajaran 01 kini 3 sumber (McCully A, Phonemes, Allophone; ringkasan 1/2/0 cocok). |
| P1-2 JBIPA host mati | **Tertutup** | Pelajaran 02 dan 03 kini memakai `https://ojs.badanbahasa.kemendikdasmen.go.id/jurnal/index.php/bipa/article/download/6096/2064`. Dicek ulang: HTTP 200, `application/pdf`. Tidak ada lagi host `kemdikbud` di blok. Isi halaman 14 sudah saya verifikasi pada QA pertama. |
| P1-3 Sumber Macmillan temuan 1 | **Tertutup, dengan batas jujur** | Macmillan diganti Cambridge *choose* (/tʃuːz/, terverifikasi) dan Cambridge *shoe*. Halaman *shoe* (`/pronunciation/english/shoe` dan entri kamus) hanya memberi /ʃuː/ tunggal: saya periksa ulang, benar. Bentuk jamak /ʃuːz/ tidak tercantum di halaman Cambridge, Oxford Learner's, atau Merriam-Webster (Collins menampilkan pemeriksaan keamanan yang tidak saya lewati). Terriya menandainya "perlu verifikasi". |
| P2-1 Note McCully | **Tertutup** | Note kini: "hlm. 2–3 tulisan dan bunyi, §1.6 hlm. 10 eksperimen pin, nip dan spin; cuplikan berhenti pada hlm. 10 sebelum pembahasan spin lengkap." Cocok dengan PDF: eksperimen *pin*/*nip* (plosion atau aspirasi) ada di hlm. 10, dan cuplikan berakhir di sana; *spin* hanya disebut dalam kalimat pengantar. |
| P2-2 Lorenz hanya extract | **Tertutup** | Kedua note (bab 12 dan 13) memuat "hanya extract penerbit…". |
| P2-3 Evaluating speaking | **Diterima (opsi dipertahankan)** | Tetap `perlu-cek` dengan note yang membatasi cakupan; alasan Terriya (membahas stress dan intonasi dalam konteks fungsi komunikasi) memang benar menurut halaman yang saya baca. Tidak lagi penghalang. |
| P2-4 Aksen American English | **Tertutup** | Note rug.nl memuat "American English". |

## Nilai penandaan "perlu verifikasi" untuk *shoes*

**Cukup jujur.** Alasannya: (1) catatan Terriya tidak mengklaim bahwa Cambridge *shoe* memuat /ʃuːz/; ia menulis eksplisit bahwa bentuk jamak "tidak ditampilkan" dan bahwa bukti belum tertutup; (2) bagian yang dibuktikan sumber, yaitu *choose* /tʃuːz/, *shoe* /ʃuː/, dan definisi pasangan minimal BC, memang mendukung kesimpulan lewat aturan jamak reguler (/z/ setelah vokal): *shoes* = /ʃuːz/ dan *choose* = /tʃuːz/ hanya beda /tʃ/ vs /ʃ/. Keraguan nyata kecil; (3) kalimatnya menyebut dasar "transkripsi bentuk jamak yang tercantum pada materi", jadi pembaca tahu itu transkripsi pelajaran, bukan sumber luar. Kelemahan: bukti agak melingkar (transkripsi pelajaran sendiri) sampai diverifikasi.

**Saran opsional, bukan penghalang:** untuk menutup bukti tanpa bergantung pada bentuk jamak, ganti pasangan contoh dengan *chew* /tʃuː/ dan *shoe* /ʃuː/. Keduanya punya halaman Cambridge langsung: `https://dictionary.cambridge.org/pronunciation/english/chew` (UK/US /tʃuː/) dan `https://dictionary.cambridge.org/pronunciation/english/shoe` (UK/US /ʃuː/). Saya baru membuka kedua halaman; belum menilai apakah *chew* cocok untuk contoh kalimat pelajaran.

## Format (diuji ulang dengan skrip)

6 blok, 28 baris, 21 URL unik; semua tiga kolom; tanpa `?page=`, `#page=`, kutip, Wikipedia, atau host `kemdikbud`; 23 `ok` dan 5 `perlu-cek`; 28 note, maksimum 223 karakter (≤300).

## Yang tidak saya periksa

Soal dan kuis pelajaran, klaim lintas bahasa Indonesia–Inggris (tetap belum bersumber seperti ditandai Terriya), isi bab Lorenz di luar extract, `parseSourceLines` (tidak dijalankan).
