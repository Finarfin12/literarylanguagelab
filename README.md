# Literary Language Lab

**Learn English through reading, guided lessons, vocabulary practice, and conversations with Kala.**

[Visit the website](https://www.literarylanguagelab.my.id) · [Indonesian documentation](README.id.md)

The interface is intended for Indonesian speakers learning English. This README uses English names for its controls; the application displays Indonesian labels. Product documentation below covers version 0.5.36, including the word lens update, text at your level (0.5.6), the December 6, 2026 source audit update for the Basic Sentence Structure study module and the desktop room navigation update. Deployment-specific content and AI availability depend on administrator configuration.

## Reader conversations and compact sentence analysis (0.5.36)

The reader has one **Ask Kala** button that opens a compact chat panel without leaving the book. It uses the same conversation history as the full Kala page. Closing or minimizing the panel preserves the current conversation while the reader remains open. Ctrl+1 toggles the panel and Escape closes it. Authorized reading context includes the book title and up to 3,000 characters from the current reading position; the passage is treated as quoted data and is not stored in conversation context.

Detailed analysis now asks the model for compact surfaces and a constituency tree. The server computes exact UTF-16 offsets and applies the existing strict validator. Low reasoning effort is passed only to GPT-OSS models. The 4,096-token ceiling and one-attempt limit remain in place. Incomplete output asks the reader to choose a shorter sentence, while temporary provider limits have a separate retry message. Legacy parsing and highlighting keep their existing contracts. No provider, model routing or database schema is changed.

## Interactive lessons and morphosyntax (0.5.35)

Morphosyntax details add explicit word-form and constituency details to book lookup, sentence analysis, Sentence Architect and Grammar Clinic, plus reviewed examples in relevant lessons. It distinguishes word classes, phrase categories and grammatical functions. Irregular forms stay whole when a reliable surface segmentation is unavailable. Tree details open on request and include a text outline and available alternative readings. Generated analyses are labelled and are not guarantees of linguistic accuracy. The original reading text and the existing translation, highlight and grading flows remain available. See [the morphosyntax contract and verification boundaries](docs/v6/MORPHOSYNTAX_M1.md).

All 150 published lessons across 30 subjects now have matching published server revisions and 450 private activity definitions. The additive activation adds 147 lessons and 441 keys while preserving the three pilot revisions, retired history and complete reading material. A missing or mismatched revision still falls back to full reading. See [activation, recovery and verification boundaries](docs/v6/JOURNEY_ALL_E1.md).

Each lesson provides two inline activities and a final practice relevant to its topic. Select **Start practice** to create or resume a private server session. Opening, refreshing or prefetching a lesson does not start practice. **Read in full** preserves the original material, sources, tasks and completion control.

The server grades answers and stores the first answer or explicit explanation reveal atomically. A repeat request resumes the saved result; a conflicting answer is rejected. Revealed explanations are counted as assisted practice. Practice does not change CEFR, spaced repetition, skill evidence or official lesson completion. The core flow uses no paid AI.

The active pilot manifest revision is `pilot-r2-20261212`. Seed exports use typed PostgreSQL text literals for answer displays and JSONB only for structured fields. Recovery preserves retired revision history, takes table locks, and verifies all authored fields before commit.

Availability requires the existing study feature flag, published private revisions and matching server hashes. Missing configuration or unavailable readiness falls back to full reading. Activation uses the existing 0040/0041 schema without new DDL. All 147 new revisions and 441 keys passed exact production readback; authenticated production UI and provider smoke remain untested. Next.js and its lint configuration are pinned to 16.5.1; the manual service worker remains in place.

## P1 access and signup repair (0.5.32)

The guarded database candidate restricts text updates to their owner or an administrator, preserves public reads and existing delete access, and prevents ownership transfer. New avatar uploads use an account namespace with matching Storage ownership. Legacy avatar objects remain readable and immutable. The signup trigger uses the current profile schema, ignores metadata roles and handles username collisions without overwriting profiles.

The P1 database patch and avatar permission correction were deployed with version 0.5.32. Email codes are outside this patch. See [security behavior, migration prerequisites, SQL checks and safe containment rollback](docs/security/P1.md). Native PostgreSQL checks do not replace full Supabase Auth and Storage HTTP tests; those service-level checks remain required before release approval.

## Listening score and playback repair (0.5.31)

Dictation now measures normalized transcript agreement with ordered token edit distance. Scores remain between zero and one hundred; repeated words, missing words, substitutions and added words affect the result. This is not a calibrated measure of listening ability. Uploaded audio without a reference transcript remains an unscored exercise and sends no score evidence. Empty quizzes cannot produce an invalid numeric score. Existing historical progress is unchanged.

Audio files and browser speech share play, pause, resume, replay and speed controls. Changing browser speech speed restarts the passage from the beginning; changing speed while paused makes the next playback start from the beginning. Unsupported speech and playback failures show a readable message. Leaving or replacing an exercise cancels its speech, pending generation and audio playback, releases audio resources and revokes uploaded blob URLs.

Audio files retain native seeking and volume controls. Native play and pause also update the shared player state; browser speech uses its own controls.

This repair was merged separately before version 0.5.32. Tests use synthetic transcripts, mocked speech and a silent local WAV fixture without accounts, database writes or paid AI. Audible speech quality, device-specific pause behavior and authenticated production sessions have not been verified. Other Room I audit findings and lesson pilots are outside this patch.

## Open book and quill brand icon (0.5.27)

The selected green-and-gold SVG is the source for the favicon, app icon, install icons and brand marks on the home page, login and sidebar. Navigation and feature icons keep their existing meanings. Compatibility images include PNG 192/512, Apple 180 and an ICO with 16/32/48 entries. The maskable icon uses an opaque green canvas with the artwork inside the central safe circle. Rebuild derivatives with `node scripts/export-brand-icons.mjs`.

The manual service worker refreshes the versioned brand assets without deleting book, progress or offline caches. The inactive generated-worker plugin has been removed so webpack cannot overwrite that policy or register a competing worker. Each icon URL has one owner. Installed launcher icons can take longer to refresh depending on the operating system; device launchers have not been verified.

## Module sources, wave 4 (0.5.25)

The last eleven vocabulary, culture and language structure modules replace 231 Wikipedia references with audited academic and institutional sources, completing 577 replacements across 27 modules. No module content file links to Wikipedia any more. Lesson text and quizzes are unchanged in this wave. Published lessons are served from the database, so readers see the new sources only after the database content is synchronised.

## Module sources, wave 3 (0.5.24)

Eight literature and writing modules (fiction translation, introduction to English literature, literary analysis writing, critical theory, critical reading, essay writing, paragraph and letter writing, and summarising) replace 173 Wikipedia references with audited academic and institutional sources. Lesson text and quizzes are unchanged. Published lessons are served from the database, so readers see the new sources only after the database content is synchronised.

## Module sources, wave 2 (0.5.23)

Five translation and research modules (source text analysis, translation basics, translation theory, translation revision and translation research) replace 116 Wikipedia references with audited academic and institutional sources. Lesson text and quizzes are unchanged. Published lessons are served from the database, so readers see the new sources only after the database content is synchronised.

## Syntax complements (0.5.22)

Syntax analysis now separates complements from objects, giving six coloured roles: subject, verb, object, complement, modifier and connector. Compound verb phrases such as "came to be called" are requested as a single verb. Tests used synthetic fixtures only, so the accuracy of the live provider has not been verified.

## Module sources, wave 1 (0.5.21)

Three study modules (specialised domain translation, speed reading and main ideas, and translating informative texts) replace 57 Wikipedia references with audited institutional and academic sources. The medical translation lesson now forbids trailing zeros in whole-number doses and requires a leading zero for doses below one. The reading lessons soften fixed time limits and add source attribution for summaries. These are repository content files: published lessons are served from the database, so readers see the changes only after the database content is synchronised.

## Syntax colour coverage (0.5.20)

Syntax analysis now marks five roles in colour: subject, verb, object or complement, modifier and connector. Punctuation and unclassified material stay neutral. A compact legend sits inside the status box, which is left-aligned and replaces the older legend bar. The AI model and reliability behaviour are unchanged. Tests used synthetic fixtures only, so the accuracy of the live provider has not been verified.

## Syntax analysis reliability (0.5.19)

Syntax analysis keeps the original reading text visible during loading, errors and partial results. A separate status distinguishes technical completion, failed parts and alignment limits; neutral words do not need a grammatical color. Manual retry repeats only failed or limited parts, with three requests at most in parallel, a twenty-second client deadline and cancellation on close or source changes. Sentence slices preserve source offsets and context; sentences longer than 6,000 characters stay visible without an AI request. The endpoint validates one JSON object containing text/role tokens and reports safe errors. The configured model, token budget and production settings are unchanged; no automatic repair or fallback was added.

Synthetic golden examples were independently reviewed for main-clause analysis, including passive, subordinate, coordinated and intransitive constructions. Fixture tests do not prove that the live provider now produces valid or grammatically correct results. No paid AI calls were made during QA.

## Word Lookup navigation (0.5.18)

Word Lookup A–Z now appears directly below Translate in the desktop Tools section, including a labelled shortcut in the collapsed rail. The dictionary highlights its own link; on mobile it highlights Menu while keeping the same five destinations. Dictionary content, alphabet filters, search, hub shortcuts and saved data remain unchanged.

## Core vocabulary: sixth A1 batch (0.5.17)

This release prepares 25 existing A1 entries at ranks126-150 with original Indonesian explanations, parts of speech and English examples. English definitions change only for number, high and talk; other 22 English definitions, ranks, estimated levels, forms, themes and earlier batches remain unchanged. Own is an adjective, start a noun, interest a verb, school a building and late means near the end of a period. Existing putted data is not taught as the past tense of put.

Terriya and Astraiya each reviewed 25/25 against the same content hash. The coordinator separately reviews/applies guarded forward/reverse SQL; deployment does not publish data. Coverage becomes150 of 500 A1 entries only after publication, not empirical CEFR validation. Runtime/UI/Lab/importer behavior and saved vocabulary/review schedules remain unchanged. Material/evidence: data/core-a1-batch06 and docs/v6/core-a1-batch06.

## Core vocabulary: fifth A1 batch (0.5.16)

This release prepares25 existing A1 entries at ranks101-125 with original Indonesian explanations, parts of speech and English examples. English definitions change only for child, last, too and problem under the approved decisions; other21 English definitions, ranks, estimated levels, forms, themes and earlier batches stay unchanged. Life retains the collective living-things sense, place remains a verb and lot is taught inside a lot of.

Terriya and Astraiya each reviewed25/25 on the same content hash. The coordinator separately reviews and applies guarded forward/reverse SQL; deployment does not publish data. Coverage becomes125 of500 A1 entries only after publication. Level view/add-next-ten behavior, saved vocabulary and review schedules are unchanged. Application bands are not empirical CEFR validation. Material and evidence: data/core-a1-batch05 and docs/v6/core-a1-batch05.

## Core vocabulary: fourth A1 batch (0.5.15)

This release prepares 25 existing A1 entries at ranks 76-100 with original Indonesian explanations, parts of speech and English examples. English definitions are revised only for right, even, most and back under the approved editorial decisions. The other 21 English definitions, ranks, estimated levels, forms, themes and earlier batches remain unchanged.

Terriya and Astraiya reviewed all 25 entries against the same content hash. The coordinator separately reviews and applies the guarded forward/reverse patch; deployment does not publish it automatically. Reviewed coverage becomes 100 of 500 A1 entries only after publication. The level view, add-next-ten flow, saved vocabulary and review schedules are unchanged. Application bands are not empirical CEFR validation. Material and evidence are under data/core-a1-batch04 and docs/v6/core-a1-batch04.

## Core vocabulary: third A1 batch (0.5.14)

This release prepares 25 existing A1 entries at frequency ranks 51-75 with original Indonesian learning explanations, examples and chosen parts of speech. English definitions are revised only for up, some and could to match the approved learning senses. The other 22 English definitions, ranks, estimated levels, forms, themes and earlier batches remain unchanged.

Terriya and Astraiya each reviewed all 25 entries against the same content hash. The guarded forward/reverse patch is applied separately by the coordinator after review; deployment does not publish it. Reviewed coverage becomes 75 of 500 A1 entries only after publication. The existing level view and safe add-next-ten flow are unchanged; saved vocabulary and review schedules are not migrated. Application bands are not validated CEFR evidence. Material and review evidence are under data/core-a1-batch03 and docs/v6/core-a1-batch03.

## Core vocabulary: second A1 batch (0.5.13)

This release prepares the next 25 existing A1 entries at frequency ranks 26-50, with one explicit learning sense, part of speech, an original Indonesian explanation and a natural English example. English definitions, ranks, estimated levels, forms, themes and batch01 stay unchanged. Once the coordinator publishes batch02, the reviewed coverage will be 50 of 500 A1 entries; this is not a claim that all A1 vocabulary is complete or CEFR-validated.

The existing level view and safe add-next-ten flow are reused without behaviour changes. Reviewed material, both editorial approvals and guarded forward/reverse SQL are recorded under data/core-a1-batch02, docs/v6/core-a1-batch02 and supabase/content-patches. Build/deploy does not apply the data patch automatically. The coordinator reviews and applies it; existing saved vocabulary and review schedules are not migrated. Notes about awkward existing English definitions are recorded separately without changing them in this batch.

## Core vocabulary: first A1 batch (0.5.12)

This release prepares 25 existing A1 entries, frequency ranks 1-25, with one explicit learning sense, part of speech, an original Indonesian explanation and a natural English example. Both editorial reviews passed for all 25 entries. Only the incorrect English subject-pronoun definition for he is corrected; ranks, estimated levels, forms and themes stay unchanged. This is a limited learning selection, not a validated CEFR classification or a complete dictionary of every word form.

The level view shows available Indonesian meanings, supporting English definitions and examples. Add next ten words copies Indonesian when available and falls back to English otherwise. Ownership-read errors stop the operation. Insert-on-conflict-do-nothing preserves existing words and review schedules, including concurrent duplicates; the reported count reflects rows actually inserted.

The reviewed data, attribution, guarded forward/reverse SQL and approval evidence are in data/core-a1-batch01 and supabase/content-patches. The coordinator applies the data patch after review; deploying the application does not publish the data automatically. Existing saved vocabulary is not rewritten. Never rerun the generic importers to publish this batch: they can replace enriched fields. Lab pool limits, homographs, the generic Lab save endpoint and irregular-form exercises remain separate work.

## Placement suggestions (0.5.11)

Completing the test saves a suggestion only. The result shows the current profile level and an empty manual selector. The profile changes only after the learner chooses a level and presses Use selected level. Manual profile and skill reset changes are saved atomically with history marked as manual; failed writes never report success. Historical results are shown without reapplying them. The existing adaptive algorithm remains uncalibrated. Install additive migration 0038 before merging the application: it adds versioned suggestion and manual RPCs, preserves the old RPCs for deployment compatibility, and fails closed when the new RPCs are unavailable. Retiring the old RPCs requires a separate rollout decision.

## Placement session security (0.5.10)

Placement questions and keys now stay in a server-only session. The server records each answer, rejects client scores and levels, resumes an unfinished session, and saves the suggested result in one transaction without changing the profile, skill levels, evidence or level history. Concurrent submissions return the same saved result. Sessions expire after one hour; at most three new sessions can be started per day, in addition to the existing request limits. The legacy 10-question adaptive rule is unchanged and is not calibrated: results are labelled as estimates, not certified CEFR assessments. Manual level selection remains available. The initial resume check disables actions until the server responds, so an older resume response cannot replace a new manual choice. Migration 0037 must be installed before deploying this code. Its new session result is canonical; the new flow never reads or trusts the old, user-writable placement result table.

## Module companion notes (0.5.9)

Module lessons keep a reminder to check explanations against the lesson. The help panel now says to check the lesson above, simplified explanations retain a short check reminder, and replies use the name Companion. This wording does not imply human authorship or verified answers; lesson content, sources, layout, and behaviour are unchanged.

## Touch-friendly icon descriptions (0.5.8)

Reader and shared navigation icons show Indonesian descriptions on hover, keyboard focus, or a 450 ms touch hold. A normal tap performs the action immediately; holding suppresses the action, moving more than 10 pixels cancels the hold, and touch descriptions close after 1.5 seconds or an outside touch. Core reader labels remain visible on phones. A three-second first-use guide can be replayed from Help. The current 11 lenses in 4 groups, sentence Sound tab, and level-based text adaptation are preserved. See [verification and limitations](docs/v6/L-REPORT.md).

## Word lens update

Version 0.5.7 groups the word panel into **11 lenses in 4 groups**: Meaning (Literary focus, Translation, Nuance and synonyms), Sound (Pronunciation, Rhyme), Origin and culture (Word origin, Culture, Quotes in this book) and Structure (Grammar, Collocations, Meaning map). Old lens ids still work through aliases, and Lyricism and Metaphors moved to sentence analysis.

- **Quotes in this book** replaces the former Quote lens. It searches the book you have open for other sentences with the selected word (whole words, simple word forms, or the whole phrase), shows how many times it appears, and lists up to five quotes spread across the book with their chapter and page. Tapping a quote jumps to its page and highlights the sentence; the panel stays open. No AI is involved and nothing is invented. An optional button compares the usage across the quotes shown, using only those quotes.
- One language rule: your level decides the explanation language, unless you explicitly choose Always Indonesian or Always English in Settings; Translation is always Indonesian.
- Pronunciation (IPA), Rhyme, Collocations, the Meaning map and synonym candidates come from Datamuse through the server (4 second timeout, one-day cache). When the data is unavailable the lens falls back to AI and is labelled as an AI estimate. Every answer says whether it is AI-assisted or data-based.
- Errors are no longer fatal: a malformed Meaning map or Collocations answer shows a retry message, and rate-limit (429), AI-unavailable (503) and other failures have separate messages. Late responses no longer overwrite a newer word, and an error message can never be saved with Save Word, which now stores a short definition.
- A server cache for AI lens answers is prepared in migration `0036_lens_answers.sql`. It was applied to production on December 7, 2026; the code also works without it. Datamuse announced that an API key will be required from February 1, 2027.

## Text at your level (0.5.6)

The reader now offers A1, A2, B1, B2, and C1. Its initial level is one below your profile, with A1 as the minimum and A2 when no profile level is available. Your last selection is remembered per book on this device. Enable **Text at your level**, then choose a level and an inline, below, or split layout. The analysis panel's **Simplify** follows this selection even when the reading mode is off.

Rewrites preserve events, order, names, emotions, and dialogue rather than summarising. A1–B2 use editorial sentence limits of 10/14/20/28 words and the existing NGSL bands and coverage targets from the graded-text checker. These are product guidelines, not certified CEFR assessments. C1 modernises archaic wording while preserving literary style; it has no numeric coverage badge.

The server checks A1–B2 against all core vocabulary pages. Below-target output gets at most one retry; the better coverage is retained. Badges show measured coverage, above-level vocabulary, or an unchecked status when vocabulary is unavailable. Cache keys include the exact source text hash, selected level, and rules version; cache hits consume no AI rate-limit allowance. Requests require A1–C1 and nonblank text of at most 2,000 characters.

Migration `0035_simplified_paragraphs.sql` creates a cache accessible only by the server service role, with RLS enabled and no browser grants. It was applied to production on December 7, 2026; without it, the reader falls back to uncached generation. No dependencies or environment variables were added.


## Source audit update: speech sounds and Indonesian for translators

Version 0.5.5 replaces source lists in twelve module files with 43 references from the approved audit. It corrects two consonant explanations and five spelling rules, including dependent exercises. A **Needs checking** badge preserves gaps in coverage; an **OK** source status applies only to the passages described in the audit, not to the whole lesson. The plural pronunciation used in the choose/shoes example still needs direct verification.

The [implementation report](docs/content-audits/s6-s7/REPORT.md) records the seven corrections, limited source coverage, parser output and test evidence. Parser-generated SQL and its guarded reverse patch are prepared for coordinator review; opening this PR does not apply them to production.

## Ask Kala on phones and desktop

The chat selects four examples from different categories in a bank of 48 Indonesian prompts: grammar, sentence correction, vocabulary and idioms, reading and literature, translation, and writing. Each prompt has an editorial CEFR range; selection uses the learner's level plus or minus one band, or A2–B1 when no level is set. These ranges guide prompt difficulty and are not certified assessments.

A new set is selected on entry. Use **More examples** to replace it; examples never rotate on a timer. The browser remembers only the last example IDs per account to avoid repeating the previous set, and blocked storage does not prevent use. Up to two examples can draw on the signed-in learner's latest saved word, a word due for review, or a book in their reading shelf. The server reads only that account's records. These details reach the AI only after the learner sends a message. Six opening greetings include morning, afternoon and evening variants based on the device clock. Home and Words use the same bank.

Home shows an **Ask Kala** card directly after the next-step card. Tap **Write your question…** to open the chat with the message field focused, or choose one of two example questions to fill a draft. Drafts are never sent automatically.

Words shows **Ask Kala about a word** after Review. Enter a word or phrase and tap **Ask** to open its word context; an empty field opens the regular chat. Ask Kala is also the first item in Menu. The five-button phone navigation and desktop sidebar remain available.

Both /lingowise and its /tanya-kala alias accept ?tanya= (up to 300 characters, control characters removed). Word input is trimmed and limited to 60 characters. Only links with ?fokus=1 focus the composer on arrival; ordinary visits leave the phone keyboard closed. The word form also works without JavaScript. These entry points need no database migration or new environment variables.

## Start learning

1. Choose a starting level during onboarding or take the placement test.
2. Open **Learn** at `/belajar`. Continue the current module or choose another; lessons are suggested, never locked.
3. Read a book, tap unfamiliar words, and save the words you want to practise.
4. Open **Words** for scheduled review or a short Vocab Lab session. Ask Kala when you need an explanation.

The five-step first-run tour introduces the main destinations. Replay it from the Help Center at `/help`. Learning progress is personal: there are no points, streaks, rankings, or competitions.

## Navigation and rooms

The main destinations are **Home, Learn, Read, Words, and Menu**. Phones use a bottom bar; desktop uses a sidebar. Translation, the toolkit, and Ask Kala also have sidebar entries. The three rooms group the wider feature collection by purpose: **Room I: English learning**, **Room II: reading and literature**, and **Room III: translation**. The toolkit contains text-analysis tools; it does not replace the rooms, course, study modules, daily phrases, or tests.

In version 0.5.2, the desktop sidebar shows **Room I, Room II, Room III, and My collection directly**. Each group shows its tool count and can be expanded or collapsed; that choice is remembered per device, while the group containing the current page opens automatically. The groups share their sections, links, and counts with the phone Menu at `/menu`. **More** contains Community items, and the toolkit remains available. Collapsing the sidebar leaves an icon rail whose room icons open their room pages. Use Menu or feature search to find any destination. Touch-friendly icon descriptions are included in version 0.5.8.

Press **Ctrl+K** (Cmd+K on Mac), or use Search, to find a feature. Switch to **Search in lessons** to search lesson titles and content. Course and study-module visibility follows administrator publication settings.

## Learning Map, lessons, and CEFR

The Learning Map combines Basic Course units at A0–A2 with study-module stages. It shows module codes, the current module, progress toward the next level, and a Continue action. Home uses the same next-step information. The storybook layout includes book shelves, a winding path, light and dark themes, and reduced-motion support; a complete list remains available.

Lessons support reading-time estimates, explanations of why a topic matters, tappable terms, step diagrams, normal or slow audio, copying, and the next lesson. These elements appear when the lesson includes the relevant content.

CEFR references distinguish **learning outcomes**, **recommended prerequisites**, and **not applicable** for Indonesian-language lessons. References link to descriptors in the official 2020 Companion Volume. Course grouping at A0/A1/A2 is distinct from a unit's CEFR reference. Study stages are not CEFR certificates. Available lessons depend on published content and the installed database mappings.

## Read: books, shelves, and the reader

Read at `/baca` combines book search and a shelf of books already opened. Search sources are **OpenLibrary, Gutendex, and Internet Archive**. Shelf links retain the title and author; real source covers are used when available, with a titled book spine when a cover fails. Placeholder titles are not saved.

Internet Archive separates public-domain reading inside the app from **Borrow** results. Borrowing opens the book on archive.org, requires their account and lending availability, and does not include the app's word lookup or reading companion. In-app Archive reading checks copyright metadata, prefers clean text, and cleans scanned text into paragraphs; scanned books can still contain OCR errors. Clean poetry retains its verse structure. Previously opened texts can be cached for offline reading; AI requests still need connectivity and an available provider.

### Words and sentences while reading

- **Tap or click one word** to open its meaning panel. Selecting a phrase of **2–5 words** also opens it once selection settles. Mobile selection no longer depends on lifting the finger after a long press.
- Scrolling, long presses, links, buttons, and idiom or culture tooltips retain their own behaviour. With the **Magic Wand** enabled, tapping analyses a sentence instead.
- The word panel offers **11 lenses in 4 groups**, pronunciation, context, and saving. On phones it opens from the bottom, can expand to full screen, scrolls internally, and keeps saving reachable above navigation. A temporary highlight marks the selected word.
- A one-time hint introduces tapping words. The new tap and selection handling was checked with automated Chrome touch emulation; this does not establish behaviour on every physical Android or iOS device.
- Reading tools also include the reading companion, sentence analysis, text-to-speech, simplified text, syntax highlighting, comprehension exercises, and pre-reading vocabulary where configured.

## Words, Vocab Lab, grammar, and texts

Words at `/kata` groups four tabs: **Words, Vocab Lab, Grammar, and Texts**. Words contains scheduled review, saved vocabulary, core vocabulary, dictionary, idioms, glossary, and word tools. Grammar groups topics by their recorded level and hides empty groups. Texts contains the leveled text library, text creation and import, and OCR Lens. Older library, book-search, grammar, and flashcard URLs redirect to the reorganised destinations.

**Vocab Lab** at `/kata/lab` is a short, 10-word practice without AI. Its seven formats are **cards, multiple choice, matching, word typing, sentence gaps, dictation, and translation**. Practice draws from saved words, prioritising due or weaker words, or core vocabulary at the learner's level. A shortage of saved words is filled from core vocabulary with an explanation. Saved-word results update the same SM-2 spaced-repetition schedule as Review; core words join that schedule only when saved. Dictation uses browser speech support. The old flashcard destination redirects here.

The idiom library separates **curated idioms** from **personal idioms**, with search, level filters, meanings, dictionary sources, and saving to Words. Level labels are estimates rather than official classifications. An empty collection is shown honestly; the presence of a feature does not imply every deployment has seeded content.

## Ask Kala and Help

Ask Kala at `/lingowise` (also `/tanya-kala`) opens a **conversation** with four starter questions and explanations informed by the learner's CEFR level and supplied lesson, reading, or vocabulary context. Replies support Markdown and copying. Users can stop waiting; this does not guarantee the provider has cancelled generation. Conversation history belongs to each account when the chat migration is installed, with a session-only fallback otherwise.

The **Analysis tools** tab retains all eight tools: Dialect Diver, Tone & Grammar, Vibe Translator, Mood Transformer, Diction Lab, Era Translator, Sentence Architect, and Rhetorical Spotter. Conversation does not remove these tools. Kala's listening, thinking, reply, and error poses respect reduced motion, animation settings, and hidden tabs.

The Help Center at `/help` provides searchable questions, feature guides, tour replay, and **Liter AI**, which explains how to use the application. Its room guide and quick tip explain direct desktop access, remembered expansion, and automatic opening of the active room. Liter AI is separate from Ask Kala and the in-reader companion. Its feature links are generated from the registered menu.

## Profile, level tests, and the daily word

The profile combines the current level, five skill reports with progress and evidence, a next action, and the level-up test in one level report. Learning summaries and recent activities use Indonesian. Badges and the old idiom counter are removed; community information appears separately. The level-up test is available without completing readiness suggestions, subject to the displayed cool-down between tests. The placement test helps choose an initial level; it is a separate test.

The daily-word card and its panel share one word and meaning. Selection prefers an unsaved core word at the learner's level, then a weaker saved word, then a fallback list.

## Translation, practice, community, and privacy

Existing features remain available through rooms or search: Basic Course, Study Modules, Daily Phrases, Common Mistakes, Sound Pairs, skimming and scanning, Grammar Clinic, dialogue and listening practice, translation tools, and the text-analysis toolkit. Translation Workspace handles projects by segment; Indonesian editing suggestions change the text only after Apply and can be undone. Project statistics explain their formulas and are not official grades. Translation Workshop and Translation Memory remain separate tools.

Reading clubs, the forum, reader connections, messages, and shared annotations remain available. Settings include reading and animation preferences, CSV exports, and privacy controls. AI tools require a configured provider and network access; installing the PWA does not make AI available offline.

## Administration: AI providers and MCP

Administrators configure providers from presets or a custom endpoint, test connections, fetch and synchronise model lists, edit detected capabilities and prices, assign feature routes in bulk, and test a feature. Metadata may be inferred when a provider does not supply it, so review it. Missing models become inactive and routes can use their configured fallback. OCR uses an assigned or active vision-capable model rather than a hard-coded model name. OpenRouter supports OAuth PKCE.

Admin MCP at `POST /api/mcp` uses Streamable HTTP. The admin page at `/admin/mcp` creates expiring, revocable personal tokens, shown once and stored as hashes, and supplies client configuration. Its tools manage supported content, AI configuration, and user data, with rate limits, role checks, and audit records. Tools do not expose provider API keys or delete accounts; destructive actions remain constrained by their individual tool contracts. Treat the access token as a secret.

Database migrations and content seeds are operational prerequisites, not something this README can certify for a deployment: `0029` adds CEFR mapping, `0031` curated idioms, `0032` chat history, and `0033` admin MCP. Review and apply the appropriate migrations in order. The CEFR mapping script prints a dry run unless explicitly given its apply and host-confirmation arguments. Do not commit credentials. Corrections to already published module content ship as reviewed SQL files in `supabase/content-patches/` (generated from the module files with the same parser as `scripts/import-modules.mjs`, wrapped in a transaction with row-count guards); the maintainer runs them after merge, never CI.

See [CHANGELOG](CHANGELOG.md) and the [implementation reports](docs/v6/) for change history and recorded validation limits. This documentation update does not install migrations, create accounts, or test live AI answers.

## Tech stack and architecture

Built on modern infrastructure with server-side rendering and edge computing.

### Frontend and UI
- **Framework**: Next.js (App Router, React Server Components)
- **Library**: React
- **Language**: TypeScript
- **Styling**: Tailwind CSS, next-themes (dark/light)
- **Charts**: Recharts
- **PWA**: installable, with offline mode

### Backend and database
- **Database**: PostgreSQL (Supabase) with email/password and OAuth authentication and strict Row Level Security.
- **AI engine**: Large Language Model integration for advanced text analysis, always called through one registry (`runAI`) with rate limits.

---

## Installation and local development

You need Node.js installed (22.18+, 24, or 26; TypeScript test files run natively).

1. **Clone the repository**
   ```bash
   git clone https://github.com/Finarfin12/literarylanguagelab.git
   cd literarylanguagelab
   ```
2. **Install dependencies**
   ```bash
   npm install
   ```
3. **Set environment variables**: create `.env.local` in the project root with your system credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_database_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_database_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_database_service_role_key
   ```
   AI provider keys are managed from the admin panel.
4. **Prepare the database**: create the project database and run the migrations in `supabase/migrations/` (they are idempotent and safe to re-run).
5. **Start the development server**
   ```bash
   npm run dev
   ```
   The app runs at `http://localhost:3000`.
6. **Verify changes** (before committing)
   ```bash
   npx tsc --noEmit
   npm test
   ```

---

## Admin MCP

Endpoint: `POST /api/mcp` (Streamable HTTP, JSON-RPC 2.0; `GET` answers 405). Create a token in **Admin > MCP**, then:

```bash
# Claude Code
claude mcp add --transport http lll-admin https://YOUR-HOST/api/mcp --header "Authorization: Bearer lllmcp_YOUR_TOKEN"
```

```toml
# Codex: ~/.codex/config.toml (export LLL_MCP_TOKEN first)
[mcp_servers.lll-admin]
url = "https://YOUR-HOST/api/mcp"
bearer_token_env_var = "LLL_MCP_TOKEN"
```

Claude Desktop connects through the `mcp-remote` bridge; the exact JSON is shown on the page. Tools: `list_lessons`, `get_lesson`, `update_lesson`, `list_subjects`, `list_units`, `update_unit`, `list_grammar_topics`, `upsert_grammar_topic`, `list_texts`, `get_text`, `create_text`, `update_text`, `set_text_status`, `delete_text`, `list_idioms`, `upsert_idioms`, `search_core_words`, `list_providers`, `list_models`, `sync_provider_models`, `set_model_active`, `update_model`, `list_feature_routes`, `set_feature_route`, `ai_usage_summary`, `list_users`, `set_user_role`, `usage_overview`, `lesson_feedback_list`. Requires `SUPABASE_SERVICE_ROLE_KEY` on the server and migration `0033_admin_mcp.sql`.

## Security and performance

- **Row Level Security**: personal data is protected at the database level; users cannot read or modify each other's data.
- **Server-side validation**: validation and mutations run on the server so sensitive logic is never exposed.
- **Caching**: large raw text documents are processed and cached efficiently to avoid browser performance problems.
- **Idempotent schema design**: migrations can run repeatedly without damaging data.

---

## Motivation

Many English learners stall at an intermediate plateau. Memorizing grammar books or random word lists is often boring and gives little cultural or contextual understanding.

Classic literature offers advanced vocabulary, figures of speech, and remarkable emotional depth. With AI assistance, Literary Language Lab removes the wall of "archaic text that is hard to understand" by giving friendly explanations, paraphrases, and context whenever the reader needs them.

---

<div align="center">
  <b>Built for the literary community and English learners.</b>
  <br />
  <br />
  <a href="https://www.literarylanguagelab.my.id">Try the app now</a>
</div>
