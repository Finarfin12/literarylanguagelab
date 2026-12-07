# QA Independen — Navigasi Word Lookup A–Z (`0.5.18`)

- **Reviewer:** Astraiya
- **Tanggal:** 2026-12-07 (Asia/Jakarta)
- **Worktree:** `C:/Users/atrione/OpenBot/Shared/lll-alur-v6/hasil/word-lookup-menu-work`
- **Baseline:** `f4c2a3e28cb25d7d6ed5e07119afbfcb0f655b73`
- **Spek acuan:** `C:/Users/atrione/OpenBot/Shared/lll-alur-v6/37-Word-Lookup-Menu/` (`01-PRD.md`, `02-Arsitektur.md`, `03-Implementation-Plan.md`, `04-Test-Plan.md`)
- **Keputusan:** **PASS (0 temuan P1/P2; 1 catatan P3 kecil non-penghalang)**

## 1. Hash Berkas Kode & Dokumentasi yang Diubah (`git diff f4c2a3e`)

| Berkas | SHA-256 |
|---|---|
| `components/Sidebar.tsx` | `23BE652705DA8959E705999E283BE9985046974935D296AB491B7C56ECCAB2C0` |
| `lib/primary-nav.ts` | `67895C2991027DDD2634A72C3EB1454F7E5017FB04D11DED9BA35777D7C8B192` |
| `tests/primary-nav.test.mts` | `4B1886116DA214B87A76BE0B23FB4C270BEE5720AFDB580BA2A64B3C3CD0029B` |
| `package.json` | `90C5F31F1CDCFA5A931E8996DB332EF76B4D3A81E59ED789632F62C61E346885` |

Selain itu `package-lock.json`, `README.md`, `README.id.md`, dan `CHANGELOG.md` ikut diperbarui ke versi `0.5.18`. Tidak ada perubahan pada skema DB, endpoint API, `lib/rooms.ts`, `lib/menu-config.ts`, `lib/vocab-hub.ts`, maupun `components/MobileBottomNav.tsx`.

## 2. Verifikasi Independen terhadap Spek (AC1–AC5 & Test Plan)

- **AC1 (Urutan & Tautan Alat):** Lulus. Di `components/Sidebar.tsx` (baris 224–273), blok `Alat` berurutan `Terjemahkan` (`/ruang/terjemah`) → `Word Lookup A–Z` (`/tools/a-z-dictionary`) → `Kotak alat` (`/tools`) → `Tanya Kala` (`/lingowise`). Di daftar ruang `Sidebar.tsx` (baris 314), `/tools/a-z-dictionary` difilter agar tidak ada tautan duplikat atau dua penanda aktif di permukaan Sidebar yang sama.
- **AC2 (Status Aktif & Klasifikasi Unit):** Lulus. `/tools/a-z-dictionary` dikeluarkan dari `match` `kata` pada `lib/primary-nav.ts` (baris 45–56), sehingga `activeNavKey` memetakan `/tools/a-z-dictionary` dan `/tools/a-z-dictionary?letter=z#words` ke `"menu"`, sementara `/kata`, `/vocabulary`, `/review`, `/library` tetap memetakan ke `"kata"`. Di `Sidebar.tsx`, tautan kamus memakai `aria-current={pathname === "/tools/a-z-dictionary" ? "page" : undefined}` baik di sidebar penuh (baris 239) maupun rail ringkas (baris 136), dan rail ruang memakai guard `pathname !== "/tools/a-z-dictionary"` (baris 142).
- **AC3 (Ikon, 48px, Tooltip, & Aksesibilitas):** Lulus. Tautan penuh memakai `min-h-[48px]` dan kelas aktif/border yang identik dengan `Terjemahkan` dan `Kotak alat`; rail ringkas memakai `IconLink` (`w-12 h-12`, 48px) dengan `tip="Word Lookup A–Z"` yang otomatis mengisi `aria-label` dan `aria-describedby` melalui `components/ui/Tip.tsx` (baris 78–80).
- **AC4 & AC5 (HP 5 Tujuan, Hub/Rooms, Data):** Lulus secara inspeksi diff. `MobileBottomNav.tsx` menggunakan `activeNavKey` bersama (tidak menambah tujuan keenam), `lib/rooms.ts` dan `lib/vocab-hub.ts` tidak diubah sehingga pintasan hub/menu tetap tersedia, dan tidak ada perubahan DB/akun/progres.
- **Dokumentasi & Versi:** Lulus. `package.json` dan `package-lock.json` konsisten `0.5.18`; `README.md` (Inggris murni), `README.id.md`, dan `CHANGELOG.md` selaras dengan perilaku baru.
- **Uji Unit Independen:** `node --experimental-strip-types --test tests/primary-nav.test.mts` dijalankan langsung pada worktree: **6/6 lulus (0 gagal)**.

## 3. Catatan Kecil (P3, Non-Penghalang)

- Pada rail ringkas (`Sidebar.tsx` baris 137), tautan `Word Lookup A–Z` menggunakan `w-12 h-12` (48px) sedangkan `Menu` dan tombol ruang di rail menggunakan `w-11 h-11` (44px). Keduanya memenuhi ukuran sentuh aksesibel dan tidak menghalangi.

## 4. Batas Verifikasi

- Pemeriksaan ini dilakukan **read-only** terhadap spek, `git diff f4c2a3e`, kode sumber worktree, serta eksekusi langsung `tests/primary-nav.test.mts`.
- **Tidak dijalankan oleh reviewer:** render visual browser desktop/mobile (1280px/375px, terang/gelap) dan `next build` / full test suite 73 berkas (mengacu pada bukti uji Sonnettia di folder QA ini). Tidak ada perubahan kode, DB, merge, atau deploy.
