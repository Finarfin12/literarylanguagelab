# Word Lookup navigation QA — 0.5.18

Baseline: origin/main f4c2a3e. Scope: approved documents 37-Word-Lookup-Menu, AC1–AC5. Not merged or published by implementer.

## Changes

- Sidebar Tools: Translate → Word Lookup A–Z → Toolbox → Ask Kala, unchanged dictionary URL.
- Dedicated 48px labelled dictionary shortcut in collapsed rail. Dictionary gets one active link; room shortcut is omitted only in the sidebar, preserved in mobile menu and hubs.
- Shared activeNavKey assigns dictionary to Menu, retaining five mobile destinations. Dictionary functionality/data untouched.
- README English/Indonesian, CHANGELOG and existing package/lock versions updated. No plugin manifest or dependency changes.

## Verification

| Scenario | Result | Evidence |
| --- | --- | --- |
| T1 order, URL, one sidebar shortcut | PASS | DOM order; one aside dictionary link; keyboard Enter and mobile menu click reach same URL |
| T2 active state and regressions | PASS | dictionary/query/hash active; Kata inactive; /kata, /vocabulary, /review keep Kata; navigation unit assertions |
| T3 desktop and accessibility | PASS | CSS innerWidth1280; normal/rail light/dark screenshots;48px links; Tab from Translate focuses dictionary, visible outline, Enter; rail tooltip and one active item |
| T4 mobile | PASS | CSS innerWidth375 both themes;5 bottom destinations, Menu active; menu search finds existing dictionary shortcut; no horizontal overflow |
| T5 dictionary preserved | PASS | public A/Z browse, apple search reduces to1; word click /tools/lexicon-search?word=apple; lexicon POST mocked once to avoid AI; return navigation and Kata hub shortcut verified |
| T6 project checks | PASS |73/73 unit test files; tsc --noEmit exit0; production next build --webpack completed; lint equal baseline232 errors95 warnings,0 additions |

Astraiya independent inspection and navigation unit review: PASS,0 mandatory corrections; exact source hashes in WORD_LOOKUP_MENU_REVIEW.md. Reviewer did not repeat browser/build.

## Harness corrections and limitations

Initial obsolete dependency junction corrected; full unit suite rerun after build because generated service-worker file temporarily disappeared during concurrent build. Final73/73 passes use restored tracked worker. Build generated worker/workbox artifacts excluded from PR.

Browser target ambiguity/covered link resolved with exact targets and scrolling. Browser viewport metadata subtracts scrollbars; requested widths verified through window.innerWidth.

Mock realtime websocket requests fail because HTTP fixture has no realtime implementation. Rapid full-document navigation produced ServiceWorker registration AbortError; service workers were not disabled. This is not a claim of an error-free browser session. No physical device, real account, real AI/email/TTS, production DB or protected Preview interaction tested.

## Cleanup and artifacts

No SQL database or real account was used or written. SQL zero counts are not applicable and not claimed for production. HTTP fixture overrides remained empty (0 keys),0 persisted fixture rows,0 real accounts created. Synthetic cookies removed, localStorage0, service workers0, caches0; task browser tab closed. Local servers3137/54324 stopped; local env override and generated workbox removed. No user data deleted.

External evidence directory: Shared/lll-alur-v6/hasil/word-lookup-menu-qa/. Contains8 PNG screenshots, browser-results.json, unit/build/typecheck/lint logs, lint comparison, cleanup.json, independent review and source hashes. Only navigation, tests, documentation and existing versions enter PR. No Gutenberg/Wikipedia/DB/runtime dictionary changes.
