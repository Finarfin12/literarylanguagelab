# PR A4: Tanya Kala, reading covers and curated idioms

Branch: `v6/a4-tanya-kala`, based on main `7093579`. Version: **0.4.0**. Do not merge automatically.

## Delivered

- K0-A (`1e1d365`): original covers by book source, lazy loading and BookSpine on image failure; placeholder titles/authors are excluded from reading-session writes and shelf display, with Gutenberg header recovery. Existing shelf and reader features remain.
- K0-B (`38d4d19`): curated and personal idioms remain separate; level/search filters, Indonesian/English meanings, examples, estimated-level labels, register, dictionary sources and Save to Vocabulary. Migration 0031 is byte-identical to the coordinator's supplied file (SHA-256 `E3B2DC6727F7347CC1172481573ADB69F0D0C7A8C4B2C9FDB888D1ED69ABC295`). No idiom data was imported.
- K1–K8: conversation-first Tanya Kala, existing analysis tab, `/tanya-kala` redirect preserving query parameters, CEFR tutor prompt, optional server-loaded lesson/text/word context, four starters, safe Markdown, copy, Enter/Shift+Enter, stop waiting, Indonesian errors and per-account history with a mobile dialog.
- A1–A5: existing SVG poses with 180 ms crossfade, 2 px breathing, random 4–6 second blinks, listening tilt, thinking dots, answering greeting and error pose. Reduced motion and account animation settings disable motion. Visibility events pause animation. Dark mode retains the cream medallion.
- Migration 0032 defines owner-scoped chats/messages and copies the configured `liter-ai` model route for `kala-chat`. An identity ordinal preserves message order even when timestamps match. Before migration, successful responses remain usable in the open page and the UI explicitly reports session-only history.
- S1: Beta and Laboratory Result removed, ordinary Indonesian subtitle, Sparkles replaced with MessageSquareText because the panel contains textual answers. Help's Liter AI is unchanged.

## Verification

| Check | Result / evidence |
|---|---|
| TypeScript | PASS, `tsc --noEmit`, exit 0 |
| Lint difference vs main/A3 | PASS, 344 → 337 findings, **0 new** |
| Production build, fake environment | PASS, exit 0; loopback Supabase with dummy credentials only |
| Unit suites | PASS, **56/56** files, including executable mocked Kala API tests |
| Kala API | 401 for GET/POST/DELETE without login; 429 preserved; foreign chat read/delete/send rejected; server CEFR/context used; history ordered; missing migration falls back to session-only |
| Migration 0032, local PGlite | Applied twice; route copied; owner CRUD; cross-user SELECT/INSERT/DELETE denied; role/8,000-character constraints; cascade deletion |
| Local SQL cleanup | `users=0, chats=0, messages=0, routes=0` after assertions |
| Contrast | 34 token checks pass. Error/card: light **6.57:1**, dark **6.01:1**. Primary button text: **4.92:1** / **9.14:1** |
| Browser interaction | Starters populate composer; Enter sends; Shift+Enter retains newline; answer copy reaches “Tersalin”; stop preserves messages; 429 keeps the question; history reopens in correct order; Escape closes mobile dialog and restores focus; context chip detaches; alias preserves word context |
| Mobile layout | No horizontal overflow at 375 px. Final composer check at 1,000 px height: Send bottom 812 px, bottom navigation starts near 931 px. Extra bottom padding keeps controls reachable |
| Reduced motion | Actual browser emulation: listening pose remains, `data-moving=false`, no motion class |
| Production mutations | **None**: no accounts, tokens, idioms, chats or migrations written to production |
| Real AI requests | **0**. Successful chat responses came from a local mock provider; pending/error screenshot states used a local browser response fixture |

Commands: `npx tsc --noEmit`, `npx eslint . -f json`, `node scripts/lint-diff.mjs <baseline> <current>`, `npm test`, `npm run build`. Runtime checks and logs are retained in `C:\dev\lll6-work`. Migration verification used `check-kala-sql.mjs` there, with local PGlite only.

## Visual evidence and Delivery Gate

Evidence directory: `C:\Users\atrione\OpenBot\Shared\lll-alur-v6\hasil`.

- **20 K0 PNGs** from the resumed work: shelf/cover and curated-idiom screens. Existing files were retained; relevant tests were rerun.
- **32 matrix PNGs**: `K-{kosong,mengetik,menunggu,jawaban,galat,riwayat,konteks,alat}-{375,1280}-{terang,gelap}.png`. Desktop history is visible beside the answer, so its history/answer files intentionally share the same capture. Mobile history has its own dialog capture. Mobile images use 1,000 or 1,200 px height; names identify CSS width.
- **2 additional PNGs**: error-pose overview and final mobile composer/Shift+Enter check.
- `K-animasi.webm`: 12-second clip from the browser recording, using local fixture responses.

| Block | Gate | Evidence |
|---|---|---|
| Ngobrol / composer | PASS | Four relevant starter questions; sentence-case labels; visible keyboard focus; 44 px controls; no horizontal overflow; mobile composer evidence |
| Message/history | PASS | Plain user/Kala labels, Markdown without raw HTML, copy outcome, honest failure and session-only notices, native modal focus handling |
| Kala motion | PASS with verification limit | Actual listening/thinking/error poses and blink recorded; reduced-motion browser check passes; hidden-tab behavior checked in code/tests, not a physical tab switch |
| Analysis tools | PASS | All eight modes remain; screenshot matrix; Beta 1 → 0, uppercase tracking label 1 → 0, Sparkles references 3 → 0 in the touched page/client. ArrowRight 0 → 0 |
| Reading/idiom K0 | PASS within local scope | K0 image set and shelf/idiom tests pass; supplied migration hash matches; no production import |

## Limits and next deployment steps

1. Review and apply **0032 separately**; this PR never applies migrations to production. The coordinator reported 0031 already installed; that production state was not independently queried here.
2. Verify `kala-chat` routing in Admin after migration. Real AI quality, real authentication and live history in Preview/production were not exercised.
3. Stop cancels the browser's wait, not necessarily provider processing; the UI says so. A response may still be saved by the server after the user stops waiting.
4. Library text context includes up to 1,500 characters. Gutenberg context uses a bounded opening excerpt when reachable. Other external books, or unavailable Gutenberg text, use saved book metadata and explicitly tell Kala to ask the learner to paste the relevant passage. The current reader page is not sent automatically.
5. Visibility pausing is covered by event-handling code and tests; a physical hidden-tab transition was not established by this browser runner. Speech input and the existing eight analysis providers were not retested with real AI.
6. Screenshots use local example data. No live Gutenberg, OpenLibrary or Internet Archive verification was performed in this resumed portion. Earlier K0 image fetching was part of the interrupted work and was not repeated.
