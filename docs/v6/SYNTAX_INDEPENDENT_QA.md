# QA Independen — Perbaikan Bedah Sintaks

- **Reviewer:** Astraiya
- **Tanggal:** 2026-12-07 (Asia/Jakarta)
- **Worktree:** `lll-alur-v6/hasil/syntax-reliability-work`
- **Baseline:** `09f9d71`
- **Spek acuan:** `lll-alur-v6/38-Perbaikan-Bedah-Sintaks/` (`01-PRD.md`, `02-Arsitektur.md`, `03-Implementation-Plan.md`, `04-Test-Plan.md`)
- **Keputusan:** **PASS (0 koreksi wajib kode P1/P2; catatan P3/pengingat finalisasi dokumentasi & versi sebelum PR)**

## 1. Hash Berkas Final yang Diperiksa (SHA-256)

| Berkas | SHA-256 |
|---|---|
| `lib/reader/syntax-contract.ts` | `D62AEC809FDD2A3EFB55128940291903A10F13A1FDEE31530443CF9B8A812A92` |
| `lib/reader/syntax-session.ts` | `C2A26D069F5DF8965D20E7C4C6D7210A0A2F069D637A175E9F895CBA76C2AFCA` |
| `lib/reader/sentence-chunks.ts` | `AB0F946822A801D175972F1C00F5FF284FB3771343ADF42C7236EA6CA9E799A2` |
| `lib/reader/syntax-align.ts` | `D82487610908BF3B87753746729E66FF924EFD20AD6F7A5CF05B4E89AE4D0771` |
| `app/api/highlight-syntax/route.ts` | `41C09144473CAD80B558A5B95A6C11B8D91818C86178E04B96716393765C3653` |
| `components/reader/SyntaxAnalysis.tsx` | `C60250A3C64ACA8AEAC85E19F5998EC631F7E5C4E4CEE1557E99807711256A17` |
| `components/reader/InteractiveParagraph.tsx` | `9D7889A1BE469F5E902481C6207039A125A11FAEAE70CE19F638BBE9242699C1` |
| `components/reader/TextDisplay.tsx` | `7DC59E0C79D33025DB4DC0DDFAB6AB0B4346ED8BE743CE0EEB8A8F630A4A6CC0` |
| `lib/ai/providers/openai-compatible.ts` | `3B9CD574D4430F44450BC4CE607807F2D559E1A65B303A363B653F997AC1B595` |
| `lib/ai/run.ts` | `A763C1B466FC1BE5E813CC6219633CCD2A3AA11233655DB7ED42408458BBCDE1` |
| `tests/syntax-reliability.test.mts` | `FE44578C5FB5D130E5F5A83F2D4F4CA1547CA82E903CADEFBF6DB394B0133315` |
| `tests/syntax-align.test.mts` | `29408FCED17EFAF2E7435D146553B013B0506294E627B885C0D3C239714EEC1B` |
| `data/syntax-golden/fixtures.json` | `457B8CE6BA688D1D9006C1678B9F275E76ED86E4A4C6F1B311EC89CDCB602319` |

## 2. Verifikasi Independen AC1–AC8

- **AC1 (Preservasi teks & pemisahan status):** Lulus. `SyntaxAnalysis.tsx` memisahkan blok status (`data-no-lookup data-reader-status select-none`) dan mencegah propagasi klik/seleksi; `TextDisplay.tsx` mengecualikan `[data-reader-status]` pada seleksi frasa dan mengambil konteks kalimat hanya dari `[data-syntax-source]`. `[data-syntax-source]` merender `p.text` utuh atau token ter-align yang dijamin `concat(tokens) === p.text`.
- **AC2 (Status & `Other` netral):** Lulus. `syntaxSummary` (`syntax-session.ts`) membedakan `idle`, `loading`, `complete` (secara teknis, tetap perlu dibaca dalam konteks), `partial` (dengan hitungan berhasil vs gagal/unsupported), `error`, dan `limited`. `alignSyntax` menempatkan celah sebagai `Other` yang sah dan hanya menandai token gagal-cocok di `unmatched`.
- **AC3 (Race/Cancel/Retry/Cache):** Lulus. `createSyntaxSession` menaikkan `generation` di `run()` dan `cancel()`, membatalkan `AbortController`, membersihkan timer `SYNTAX_DEADLINE_MS` (20.000 ms mencakup headers + body lewat `Promise.race`) di `finally`, dan mereset bagian `loading` ke `idle` saat dibatalkan sehingga buka ulang tidak stuck. `retry()` hanya mengulang `(error || limited) && canRetry`, menghapus `error` lama, dan menjaga hasil valid. Sesi diikat ke `SYNTAX_CONTRACT_VERSION + ":" + text`.
- **AC4 & AC6 (Kontrak API, Truncation, Privasi, Global Provider):** Lulus. `app/api/highlight-syntax/route.ts` memvalidasi input sebelum AI (`413 INPUT_TOO_LONG` > 6.000, `400 INVALID_INPUT` nonstring/kosong), mempertahankan auth/rate-limit, mengirim prompt JSON object yang konsisten dengan `response_format: { type: "json_object" }`, menolak `finishReason === "length"`, JSON rusak, array/null/role invalid/total > 12.000 (`502 INVALID_ANALYSIS` / `PROVIDER_FORMAT_ERROR`), serta memetakan `ProviderError(400)` ke `502 PROVIDER_FORMAT_ERROR` tanpa raw error. `runAI` memakai `singleAttempt: true` (tidak mengubah fallback fitur lain) dan `redactUsage: true` (`user_id: null`, `error: "UPSTREAM_ERROR"`). `openai-compatible.ts` hanya mengekspos `finishReason` secara opsional dan backward-compatible.
- **AC5 (Segmentasi):** Lulus. `sentence-chunks.ts` memotong exact slice per maksimal 2 kalimat tanpa kuota 45 kata, menjaga singkatan (`Mr.`, `Mrs.`, `Dr.`, dll.) serta kutipan penutup, dan menandai kalimat > 6.000 karakter sebagai `unsupported` tanpa memotong atau mengirim ke AI.
- **AC7 (Golden Fixture):** Lulus berdasarkan review bahasa independen Terriya (`review-terriya.md`, 6/6 PASS, sintetis).
- **Uji Unit Independen (dijalankan di turn ini):**
  - `tests/sentence-chunks.test.mts`: **8/8 lulus**
  - `tests/syntax-align.test.mts`: **9/9 lulus**
  - `tests/syntax-reliability.test.mts`: **14/14 lulus** (termasuk regresi StrictMode effect replay; 0 panggilan AI berbayar, 0 DB write).
- **Recheck Fokus (StrictMode & Case/Whitespace):** Lulus. `syntax-session.ts` menunda penjadwalan worker lewat `await Promise.resolve()` sebelum `if (valid())`, sehingga replay effect StrictMode tidak melepas request ganda; `syntax-align.ts` (`if (m[0] !== w) unmatched.push(index)`) menandai pemulihan case/whitespace sebagai `limited` dengan teks sumber tetap utuh.
- **Recheck Akhir (`TextDisplay.tsx` Dialog Inspeksi):** Lulus. Penambahan `role="dialog"`, `aria-labelledby="syntax-inspect-title"` yang berpasangan dengan `<h3 id="syntax-inspect-title">`, serta `max-h-[85dvh] overflow-y-auto` mencegah kepala dialog keluar dari viewport 375px saat status dan teks tampil bersamaan, tanpa mengubah state/perilaku lain.

## 3. Catatan Pengingat Sebelum PR

- Dokumentasi (`README.md`, `README.id.md`, `CHANGELOG.md`) dan kenaikan versi (`package.json` / `package-lock.json`) belum ada di diff kerja saat ini; pastikan disinkronkan sebelum PR dibuka.

## 4. Batas Verifikasi

- QA ini bersifat **read-only** atas kode, spek, diff, dan 3 suite unit terkait (`30` skenario/kasus uji).
- **Tidak dijalankan oleh reviewer:** full test suite, typecheck/`next build`, uji browser 375/1280 terang/gelap (yang sedang dijalankan Sonnettia), serta uji model AI nyata di produksi (sehingga perilaku respons model nyata tetap belum diverifikasi di fase fixture ini). Tidak ada perubahan kode, DB, model, atau PR.
