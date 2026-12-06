# MCP admin OAuth 0.6.0 — QA

Tanggal: 6 Desember 2026. Branch: `v6/mcp-oauth`, basis `ce79950` (main terbaru saat diperiksa). PR: https://github.com/Finarfin12/literarylanguagelab/pull/13.

**Status: sebagian, tetap draft.** Implementasi dan pemeriksaan lokal selesai. E2E klien nyata dan screenshot Preview belum selesai: Preview meminta login Vercel, koneksi Vercel yang tersedia tidak memiliki tim proyek, dan pengguna membatalkan takeover login. Jangan menyatakan klien kompatibel atau melakukan merge berdasarkan hasil lokal ini.

## Implementasi

- Discovery PRM/ASM, DCR klien publik, persetujuan admin, PKCE S256, token opaque, rotasi refresh, pencabutan, pengikatan resource/origin, scope baca/tulis, dan audit grant tersedia.
- Token manual tetap melalui jalur lama; tidak ada dependensi auth atau environment variable baru. Versi package dan lockfile: 0.6.0.
- README EN/ID, CHANGELOG, FAQ dan panduan Pusat Bantuan, serta APP_DOCS Liter AI diperbarui dalam PR ini.
- Pemeriksaan lanjutan memperbaiki `state` yang sebelumnya dipotong 500 karakter; regresi menguji persetujuan dan penolakan dengan state panjang serta karakter khusus.
- Sakelar `MCP_OAUTH_ENABLED` kini juga menutup halaman izin, server action, dan preflight dengan 404. Jalur sakelar halaman/action diperiksa dari kode; belum diuji melalui browser dengan sakelar dimatikan.

## A. Unit

Semua butir berikut **lulus lokal**, melalui `tests/mcp-oauth.test.mts` (9 uji).

| Butir | Hasil | Bukti |
|---|---|---|
| A1 PKCE benar/salah/kosong/plain | Lulus | Verifier dan metode diperiksa |
| A2 redirect https, loopback/port/path, skema dan fragment | Lulus | Kasus positif dan negatif |
| A3 scope kosong/tidak dikenal/urutan/duplikat | Lulus | Normalisasi dan invalid_scope |
| A4 host izin/asing dan normalisasi www | Lulus | Origin/resource |
| A5 next relatif dan penolakan external/backslash | Lulus | safeNext |
| A6 metadata PRM/ASM, field wajib dan URL absolut | Lulus | Metadata dan WWW-Authenticate |

## B. Handler dengan Supabase palsu

`tests/mcp-oauth-flow.test.mts`: **19 uji lulus**. Ini memanggil handler Request/Response dan logika consent dengan database palsu; belum membuktikan sesi Supabase, server action Next, jaringan Vercel, atau perilaku klien nyata.

| Butir | Hasil | Bukti |
|---|---|---|
| B1 discovery → register → authorize → token → 29 tools → refresh | Lulus lokal | Alur penuh handler, rotasi token |
| B2 kode dipakai ulang, grant dicabut | Lulus lokal | Token sebelumnya menjadi 401 |
| B3 kode kedaluwarsa 60 detik | Lulus lokal | expires_at dan penolakan |
| B4 client_id/redirect berbeda | Lulus lokal | invalid_grant |
| B5 refresh lama dipakai ulang | Lulus lokal | Grant dicabut, akses baru 401 |
| B6 non-admin | Lulus lokal | Tidak ada kode atau grant |
| B7 Tolak | Lulus lokal | access_denied dan state asli; regresi state panjang |
| B8 klien tidak dikenal/redirect tidak terdaftar | Lulus lokal | Halaman galat tanpa redirect |
| B9 read-only | Lulus lokal | Alat tulis tersembunyi dan tools/call ditolak |
| B10 resource origin berbeda | Lulus lokal | 401 |
| B11 admin diturunkan | Lulus lokal | Permintaan berikutnya 403 |
| B12 token manual | Lulus lokal | Jalur manual + suite mcp-server/mcp-tools |
| B13 batas laju | Lulus lokal | Register/token 429 |
| B14 audit dan log tanpa rahasia | Lulus lokal | grant_id dan pemeriksaan string pada audit/log konsol palsu; bukan audit log Vercel |

## C. Statis

| Pemeriksaan | Hasil | Bukti |
|---|---|---|
| TypeScript | Lulus | `npx tsc --noEmit`, exit 0 |
| Lint tanpa temuan baru | Lulus | Perbandingan multiset rule/severity/message terhadap `ce79950` pada 31 berkas kode yang berubah: 0 tambahan. Seluruh repo masih 232 error + 102 warning lama; lint penuh exit 1 |
| Build | Lulus | `npm run build`, exit 0; ada peringatan deprecation module.register dari Node |
| Semua tes | Lulus | `npm test`: 63/63 berkas; 9 unit OAuth + 19 alur OAuth |

Log lokal ada di `Shared/lll-alur-v6/21-MCP-OAuth/hasil/`: `tests.log`, `oauth-tests.log`, `tsc.log`, `build.log`, `lint.json`, dan `lint-comparison.json`. Tidak ada token/kode/cookie ditulis oleh pengujian ini.

## Migrasi

Database diperiksa lewat MCP Supabase: migrasi `0034_mcp_oauth` tercatat, empat tabel OAuth memiliki RLS, satu policy SELECT grant milik admin tersedia, dan kolom audit `grant_id` ada. PR awal melaporkan migrasi dijalankan dua kali tanpa galat; sesi pemulihan ini memeriksa skema yang sudah terpasang dan tidak mengulang migrasi tersebut.

## D. E2E Preview

| Butir | Hasil | Keterangan |
|---|---|---|
| D1 Claude Code + halaman izin + alat baca | Belum | CLI tersedia, tetapi autentikasi Preview terhalang login Vercel; belum mendaftarkan konfigurasi klien |
| D2 klien kedua SDK resmi/Desktop | Belum | Tidak dijalankan |
| D3 Cabut dari Admin → panggilan 401 | Belum | Handler revoke diuji lokal; tombol UI Preview belum diuji |
| D4 Admin MCP 1280/375 terang/gelap | Belum | Belum ada screenshot Preview; halaman login Vercel bukan bukti UI aplikasi |
| D5 akun dan data uji nol | Lulus untuk keadaan akhir | SQL langsung: akun/profil uji 0, OAuth clients/grants/codes/tokens 0, audit OAuth 0, token manual uji 0, total audit MCP 0 |

Claude Code, SDK MCP, Claude Desktop/claude.ai, Codex, dan ChatGPT **belum diuji nyata**. Contoh konfigurasi bersumber dari dokumentasi, bukan hasil E2E: [Claude Code](https://code.claude.com/docs/en/mcp), [Claude connectors](https://support.claude.com/en/articles/11175166), [Codex](https://developers.openai.com/codex/mcp).

Build Preview awal `876fa77` berstatus Vercel success. Status build commit lanjutan dicatat dalam komentar PR setelah push. Build sukses tidak mengesahkan D1–D4.

## Bukti pembersihan

Sesi pemulihan tidak membuat akun atau data uji produksi. Keadaan akhir database sudah nol sebelum sesi uji nyata dimulai. Bukti SQL disimpan sebagai `hasil/cleanup.json` dan `hasil/cleanup.sql` di folder Shared yang disebut di atas.

```sql
select
  (select count(*) from auth.users where email like '%@example.test' or email like '%.invalid') as test_accounts,
  (select count(*) from public.profiles p join auth.users u on u.id=p.id where u.email like '%@example.test' or u.email like '%.invalid') as test_profiles,
  (select count(*) from public.mcp_oauth_clients) as oauth_clients,
  (select count(*) from public.mcp_oauth_grants) as oauth_grants,
  (select count(*) from public.mcp_oauth_codes) as oauth_codes,
  (select count(*) from public.mcp_oauth_tokens) as oauth_tokens,
  (select count(*) from public.admin_mcp_audit where grant_id is not null) as oauth_audit,
  (select count(*) from public.admin_mcp_tokens t join auth.users u on u.id=t.user_id where u.email like '%@example.test' or u.email like '%.invalid') as test_manual_tokens,
  (select count(*) from public.admin_mcp_audit) as total_mcp_audit;
```

Hasil berurutan: **0, 0, 0, 0, 0, 0, 0, 0, 0**. Tidak ada penghapusan data produksi pada sesi pemulihan ini. Tidak ada server lokal atau konfigurasi MCP klien baru yang dijalankan/ditinggalkan.

## E. Setelah merge

Belum dilakukan; tetap tugas koordinator setelah review dan merge. Tidak ada merge, deploy produksi aplikasi, perubahan env Vercel, atau pembelian pada sesi ini.
