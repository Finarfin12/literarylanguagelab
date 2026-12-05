# Laporan PR admin-mcp (v0.5.0)

Branch `v6/admin-mcp` dari `main` (7093579). Spek: `docs/v6/13-Admin-MCP-dan-Penyedia-AI.md`. Migrasi hanya ditulis: `supabase/migrations/0033_admin_mcp.sql` (0031 idiom dan 0032 Kala sudah dipakai PR lain). Tidak ada yang dipasang ke produksi, tidak ada token/akun/data uji di produksi.

## Yang dibuat
| Area | Berkas utama |
|---|---|
| Dispatcher JSON-RPC (tanpa SDK) | `lib/mcp/server.ts`, `lib/mcp/schema.ts`, `lib/mcp/types.ts` |
| Token, audit, laju, Origin | `lib/mcp/auth.ts`, `app/api/mcp/route.ts`, `proxy.ts` (/api/mcp dikecualikan dari sesi; auth Bearer di route) |
| 29 alat | `lib/mcp/tools/{content,ai,users,helpers,index}.ts` |
| Halaman admin | `app/(dashboard)/admin/mcp/*`, tab "MCP", label audit |
| Preset, kemampuan, routing, sinkron | `lib/ai/presets.ts`, `capabilities.ts`, `routing-rules.ts`, `registry-ops.ts`, `providers/openai-compatible.ts` (`listModelCatalog`) |
| UI provider/model/routing | `ProviderManager`, `ModelManager`, `ImportPanel`, `RoutingTable`, `ai-actions.ts` |
| Hapus hardcode | `lib/ai/resolve.ts` (tanpa `GROQ_VISION_MODEL`) |
| OAuth OpenRouter | `lib/ai/openrouter-oauth.ts`, `app/(dashboard)/admin/providers/oauth/openrouter/route.ts` |

Pilihan: JSON-RPC sendiri, bukan `@modelcontextprotocol/sdk` (tanpa dependensi baru, dispatcher murni dan teruji). Server stateless: `POST` saja, `GET`/`DELETE` dijawab 405 (spek Streamable HTTP mengizinkan).

## Sumber yang diverifikasi (5 Des 2026)
- OpenRouter OAuth PKCE: https://openrouter.ai/docs/guides/overview/auth/oauth. Alur: `https://openrouter.ai/auth?callback_url&code_challenge&code_challenge_method=S256` → `?code=` → `POST https://openrouter.ai/api/v1/auth/keys {code, code_verifier, code_challenge_method}` → `{key}`; kode berlaku 10 menit. Bentuk `GET /api/v1/models` (architecture.input_modalities, supported_parameters, pricing per token) dicek langsung ke endpoint publik (1 permintaan).
- Preset: OpenAI `https://api.openai.com/v1` (docs API reference); Anthropic `https://api.anthropic.com/v1/` (halaman OpenAI SDK compatibility, yang menyebut lapisan ini untuk uji/perbandingan); Gemini `https://generativelanguage.googleapis.com/v1beta/openai/`; Groq `https://api.groq.com/openai/v1`; Mistral `https://api.mistral.ai/v1` (halaman endpoint models); DeepSeek `https://api.deepseek.com`; Together `https://api.together.ai/v1` (dokumentasi sekarang memakai `.ai`, bukan `.xyz`); Ollama `http://localhost:11434/v1`; LM Studio `http://localhost:1234/v1`.
- Sintaks klien MCP: Claude Code (`claude mcp add --transport http ... --header`), Codex (`[mcp_servers.x] url`, `bearer_token_env_var`), Claude Desktop lewat `mcp-remote` (`Authorization:${VAR}` tanpa spasi, token di `env`).

## Hasil uji
- `tsc` 0 galat; lint 344 → 344 (temuan baru 0); build env palsu OK (`/api/mcp`, `/admin/mcp`, rute OAuth terdaftar); tes: lihat angka akhir di PR (ditambah `mcp-server`, `mcp-tools`, `ai-providers`).
- Tes unit baru: dispatcher (initialize/ping/tools/list/tools/call/galat/batch/413), validator skema, token (hash, kedaluwarsa, dicabut, non-admin 403), Origin, ringkasan audit, laju, katalog 29 alat (deskripsi Inggris, skema ketat, tak ada alat kunci/hapus akun, hanya `delete_text` dengan `confirm:true`), 17 alat dengan Supabase palsu di memori (termasuk upsert idiom ≤200 dan kolom 0031, sinkron pratinjau vs terapkan, routing massal, daftar tidak membocorkan `api_key_encrypted`), preset, kemampuan dari metadata OpenRouter (bentuk asli)/Mistral/Together/nama, routing, resolve vision tanpa hardcode, PKCE (vektor RFC 7636), tukar kode dengan fetch palsu.
- Integrasi lokal (Next dev + Supabase palsu di memori + penyedia AI palsu), log lengkap `hasil/M-curl-log.txt`: initialize → notifications/initialized (202) → tools/list (29 alat) → list_lessons → update_lesson (draft; isi tidak berubah; input liar ditolak) → list_models → set_feature_route (OCR ke model vision berhasil, ke model teks ditolak) → sync pratinjau/terapkan (kemampuan+harga otomatis) → routing massal 43 fitur teks. Auth: tanpa token 401, kedaluwarsa 401, dicabut 401, token acak 401, kunci API biasa 401, token pengguna biasa 403, Origin asing 403, 65 permintaan → 60×200 dan 5×429. Audit 14+ baris tercatat, `feature_key`/`max_tokens` terbaca, nama berbau rahasia disembunyikan.
- Token dibuat lewat halaman `/admin/mcp` sungguhan (server action), bukan disisipkan.
- Satu panggilan dari Claude Code lokal 2.1.316 (`claude mcp add --transport http`, status Connected): `list_lessons` berhasil (`hasil/M-claude-code-call.txt`); server uji dihapus dari konfigurasi Claude Code sesudahnya.
- OAuth: `?start=1` tanpa login → 307 ke /login; dengan sesi admin → dialihkan ke OpenRouter dengan `callback_url`, `code_challenge`, `S256` benar (OpenRouter meneruskan ke sign-up karena belum login; `hasil/M-oauth-openrouter-auth-1280-terang.png`).
- Screenshot `hasil/M-*.png` (375/1280, terang/gelap): `M-mcp-*`, `M-mcp-lengkap-*`, `M-providers-preset-*`, `M-providers-impor-*`, `M-models-impor-*`, `M-models-sinkron-*`, `M-routing-*`.
- Data uji: semua di memori proses mock lokal (dimatikan). Produksi tidak disentuh.

## Belum diuji / batasan
- Tukar kode OAuth OpenRouter dengan akun nyata (butuh login pemilik); hanya sampai halaman otorisasi, plus uji unit dengan fetch palsu.
- Respons `/models` Mistral dan Together memakai bentuk dari pengetahuan dokumentasi, bukan panggilan nyata (tanpa API key); OpenRouter dicek ke endpoint publik. Gemini (`models/` diawali), OpenAI, Anthropic, DeepSeek, Groq tidak dipanggil. Daftar model Anthropic lewat lapisan kompatibel mungkin tidak tersedia (catatan di preset).
- `testFeatureRoute` (tombol uji fitur) dan `testProvider` tidak dijalankan ke penyedia nyata; fitur vision tidak bisa diuji otomatis (butuh gambar).
- `lesson_feedback_list`: tabel `lesson_feedback` belum ada di migrasi mana pun; alat mengembalikan `available:false`.
- Alat idiom memakai kolom migrasi 0031 (sudah terpasang di produksi, file ada di PR A4); diuji hanya di Supabase palsu, data 150 idiom produksi tidak disentuh.
- Pembatas laju per token hidup di memori tiap instance serverless (cukup untuk satu admin; bukan batas global).
- Claude Desktop (jembatan `mcp-remote`) dan Codex tidak dijalankan; sintaks dicek dari dokumentasi.
- Login nyata di Preview Vercel dan Preview itu sendiri baru dicek statusnya build.
- Jika PR A4 (0.4.0) di-merge dulu, versi di `package.json`/README perlu disesuaikan saat rebase (saya memakai 0.5.0).
