<div align="center">

# Literary Language Lab

**A comprehensive English e-learning platform built on classic literature**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?logo=postgresql&logoColor=white)](https://postgresql.org/)

[**Visit the website (live demo)**](https://www.literarylanguagelab.my.id)

*Indonesian version: [README.id.md](README.id.md)*

</div>

---

## About

### Version 0.5.2: rooms visible in the desktop sidebar

On desktop the sidebar now shows **Room I, II and III and "My collection" directly**, instead of hiding them under a closed "More" group. Each room opens and closes with its tool count, its sections list the same links as the phone `/menu` (both use one shared helper, so the numbers always match), the open/closed choice is remembered per device, and the room that holds the current page is always open. "More" now holds only the Community items, like on phones, and the Toolbox is unchanged. When the sidebar is collapsed it becomes an icon rail: each room is an icon with a tooltip that opens `/ruang/<slug>`.

### Version 0.5.1: tap a word to see its meaning on phones

In the reader, **a single tap on a word now opens the word panel on phones and desktop**. Before, the meaning only appeared when text was selected on mouse-up/touch-end, so a tap did nothing on a phone. Taps are told apart from scrolling and long presses (movement over 10 px or a touch longer than 500 ms is not a tap), links, buttons and idiom/culture tooltips keep their own action, and with the Magic Wand on a tap still analyses the sentence. Phrases (2 to 5 words) work by selecting text: the panel opens once the selection has been stable for 400 ms, no longer depending on touch-end (on Chrome Android a long press ends with touch-cancel). The looked-up word is highlighted until the panel closes. On phones the word panel can be enlarged to full screen and closed by swiping down, the 16 lenses and the save button stay reachable, and a one-time hint says "Ketuk kata untuk melihat artinya".

### Version 0.5.0: admin MCP and AI providers without hard-coded models

**Admin MCP.** Administrators can manage the app from an AI client (Claude Desktop, Claude Code, Codex) over MCP (Streamable HTTP, JSON-RPC 2.0) at `POST /api/mcp`. In **Admin > MCP** an admin creates a personal access token (shown once, stored only as a SHA-256 hash, 7 days to 1 year, revocable, with a last-used time) and copies ready-made client configuration. Tools cover content (lessons, units, grammar topics, texts, curated idioms, core words), AI (providers, models, model sync, feature routing, usage summary) and users/data. Safety rules: no tool can read or write an API key, no account deletion, deletes are drafts/archives except `delete_text` with `confirm: true`, every call is audited (last 100 shown in the page and written to `admin_mcp_audit`), requests are rate limited per token, and non-admin tokens get 403.

**AI providers without hard-coded models.** Adding a provider needs only a preset (OpenAI, Anthropic, Gemini, OpenRouter, Groq, Mistral, DeepSeek, Together, Ollama, LM Studio, or custom) and an API key. After saving, the connection is tested and the model list is fetched automatically, with capabilities (text, vision, tools, speech, embedding) and prices filled from provider metadata where available (OpenRouter, Mistral, Together) or guessed from the model name, and editable. "Sync models" marks models that disappeared at the provider as inactive (routes fall back to their fallback model, with a warning). Routing only offers active models with the needed capability, supports bulk actions per capability or group, and each feature can be tested. The hard-coded vision model in `lib/ai/resolve.ts` is gone: OCR uses its route or the first active vision model, otherwise the admin sees a clear error. **OpenRouter** can be connected with OAuth PKCE, without copying an API key.

Migration `0033_admin_mcp.sql` adds the token and audit tables (written only; apply it manually).

### Version 0.4.0: conversations with Kala

**Ask Kala** now opens a conversation by default, with the eight existing analysis tools in a separate tab. The tutor uses your CEFR level and optional lesson, reading, or vocabulary context. It offers four starter questions, safe Markdown, answer copying and stopping the wait. Kala changes pose while listening, thinking, answering or encountering an error; motion respects reduced-motion preferences, the display setting and tab visibility.

History belongs to each account, with session-only fallback before migration 0032 is applied. The migration is included for review only; apply it separately, then configure `kala-chat` in AI routing. Stopping the wait does not guarantee provider cancellation. Help's Liter AI remains separate. Curated idioms have level filters, Indonesian meanings and dictionary sources alongside personal idioms; migration 0031 matches the coordinator's supplied file. Reading shelves use original covers with a spine fallback, and placeholder titles are neither displayed nor saved. See the [A4 verification report](docs/v6/A4-REPORT.md) for evidence and limits.

### Version 0.3.2: profile, word of the day, and borrowing modern books

The **profile** follows the storybook design: a wavy green header, one **level report** card that merges the current level, five skills (each with a progress bar, plain-language evidence and one next-step link) and the level-up test, then a learning summary and recent activity in Indonesian. Badges, the idiom counter and the followers count in the header are gone (followers appear in a small community line only when there are any). The **level-up test can always be taken**: the readiness marks are information only, and the only thing that holds it back is the cool-down between tests, shown with an honest date.

**Word of the day** now has a single source for the sidebar card and its panel: a new word from Core Vocabulary at your level that you have not saved yet (falling back to your weakest saved word, then a fixed list), with a short Indonesian meaning. Opening a book from the reading shelf shows its real title and author even when Gutendex is down (the shelf link carries them, and the Project Gutenberg text header is a fallback).

**Borrowing**: under Read > Internet Archive a new "Pinjam" segment lists modern books that OpenLibrary marks as borrowable. The button opens the book on archive.org in a new tab; an archive.org account is required, the book is read on their site, and borrowed books are never opened in the app's reader.

### Version 0.3.0: storybook learning paths and CEFR references

The dashboard now uses warm paper surfaces, Kala's brief greeting, a focused next chapter, and a winding learning path. The learning map offers book shelves for course levels and study stages, with the complete list still available. Keyboard users can select books with Enter or Space. Both themes support reduced motion, and reading surfaces stay free of the paper pattern.

Lessons show three distinct CEFR relationships: learning outcomes, recommended prerequisites, or not applicable to Indonesian lessons. Course units keep their existing A0/A1/A2 grouping; `cefr_ref_level` stores the separate CEFR reference. Descriptor links open the official 2020 Companion Volume at the printed page. Existing lesson bodies, objectives, summaries, tasks and sources are preserved.

Reading and words are reorganised as well. **Read** (`/baca`) is book search (OpenLibrary, Gutendex, Internet Archive) with a "Rak bacaan" shelf of the books you are reading. **Words** (`/kata`) became a hub with four URL-based tabs: **Kata** (review, saved words, core vocabulary, dictionary, idioms, glossary, and a short list of word tools), **Vocab Lab**, **Grammar** (Dasar A1 to A2, Intermediate B1 to B2, Pro C1 to C2, from `grammar_topics.cefr_level`; empty groups are hidden), and **Teks** (the leveled text library, "Buat & Tambah Teks", and OCR Lens). The old routes `/library`, `/gutenberg`, `/english-lab/grammar` and `/english-lab/flashcard` still work and redirect to the new places; the menu, sidebar and Ctrl+K point to the new locations. The idiom table is empty in production, so the Idiom card says so honestly instead of inventing content.

**Vocab Lab** (`/kata/lab`) is a 10-word, five-minute practice with no AI, points, streaks or confetti. It has seven formats: Kartu, Pilihan ganda, Pasangkan, Ketik kata, Isi kalimat, Dikte (browser text-to-speech) and Terjemahkan (a short sentence, graded loosely by normalising case and punctuation). Words come from your saved words (due first, then weakest; any shortfall is filled from Core Vocabulary with a note) or from Core Vocabulary at your level. The format is chosen per word from how well you know it, and distractors come from `core_words` of the same part of speech and level. Results update the spaced-repetition schedule of saved words through the **same SM-2 function as Review** (`lib/srs-review.ts`); core words only enter the schedule if you choose "Simpan ke Kata". No migration is needed. The old Flashcard SRS page redirects to Vocab Lab.

Migration `0029_cefr_mapping.sql` and the reviewed mapping (150 lessons, 12 units, 94 descriptors) are supplied for a separate operator review. They have **not** been applied to production. Until the migration is installed, readers fall back to the previous queries and hide CEFR details. `node scripts/apply-cefr-mapping.mts` only prints a dry run. Writing requires `--apply --confirm-host <target-host>` and environment credentials; do not commit credentials or environment files. See [the A2 report](docs/v6/A2-REPORT.md) for validation and installation notes.

Literary Language Lab is an e-learning app that helps people learn, understand, and master English by dissecting classic literature.

Instead of an ordinary textbook curriculum, it uses immersive reading and AI-powered analysis. Learners can read tens of thousands of free books, break down any word with AI, collect vocabulary in a Vocabulary Bank, and memorize it for good with spaced repetition.

The interface is in Indonesian (the main audience is Indonesian speakers learning English); this README describes the product in English.

---

## Features

### 1. Public domain books and the Text Library
- Direct integration with public domain libraries: instant, free access to 70,000+ classic books.
- **Three search sources** (underlined tabs) on the Classic Books page, with a book-spine fallback when a cover fails to load: **OpenLibrary**, **Gutendex**, and **Internet Archive** (v6). Internet Archive only lists English books that are safe to read in terms of copyright (Gutenberg collection or not-in-copyright status, never lending-library collections), prefers clean `.txt` files over scanned `_djvu.txt` text, cleans OCR output (scanned lines are joined into normal paragraphs, spacing before punctuation is fixed; real poems in clean texts stay verse), and shows a "scanned text, possible typos" notice for scanned books. All Internet Archive requests go through server routes with rate limits, an 8-second timeout, caching, and a generic User-Agent.
- Search fallbacks keep books available when one source is down.
- Offline reading for texts you have opened before.
- OCR scanning: turn a photo of a physical book page into digital text.

### 2. LingoWise AI (8 literary analysis modes)
An assistant that dissects any English text through eight lenses:
- **Dialect Diver**: dialects, accents, and archaic slang.
- **Tone & Grammar**: grammatical structure and CEFR level.
- **Vibe Translator**: carries emotional nuance across without losing the meaning.
- **Mood Transformer**: recasts the mood of a text.
- **Diction Lab**: why the author chose particular words.
- **Era Translator**: archaic English to modern English and back.
- **Sentence Architect**: syntactic analysis of complex sentences.
- **Rhetorical Spotter**: figures of speech, metaphor, irony.

In the v6 navigation this assistant is called **Tanya Kala** ("Ask Kala").

### 3. Interactive tools
- **Reading Companion pop-up**: discuss any passage instantly with an AI assistant while reading.
- **In-reader sentence analysis**: select a sentence on desktop, or use the **Magic Wand (inspect mode)** on mobile, to get translation, grammar (with a visual anatomy), idioms, and figurative language.
- **Graded Reader (Simplify B1)**: rewrites archaic literary text into modern intermediate English.
- **Pictionary mode**: turns a hard word or phrase into an icon or emoji.
- **Text-to-speech**: hear sentences and paragraphs read aloud.
- **Syntax highlighting (training wheels)**: colors each word by role (subject, verb, object).
- **Comprehension quizzes and listening challenge**: dynamic quizzes and spoken tests after each chapter.
- **Alter Ego Chat**: talk to a virtual agent playing a famous author.
- **Story Quiz**: a short story built from the vocabulary you are studying, followed by questions.
- **Translation Workshop**: split-screen translation with AI feedback (equivalence, register, back-translation).
- **A-Z Browser and Lexicon Search**: a full dictionary with synonyms, rhymes, and cultural context.
- **Paraphrase Challenge**, **Pronunciation Clinic** (browser-native or Whisper speech-to-text scoring), **Writing Prompts** (summarize a story with newly learned words; AI scores grammar, vocabulary, and coherence).
- **All Toolkits Hub** (the "Kotak alat" in v6): a visual app drawer for 30+ mini analysis tools with search and category filters.

### 3a. v6 learning flow (Learning Map, Words hub, and Kala)
One clear path for beginners, with no games, streaks, points, or locked features.
- **Primary navigation**: Home · Learn · Read · Words · Menu (bottom bar on phones, sidebar on desktop). Community and the older rooms live under Menu → More.
- **Learning Map (`/belajar`)**: one map from the Basic Course (levels A0–A2, module codes such as `A1.3`) to the study-module stages (Foundation, Transition, Deepening, Advanced; codes such as `F.2`). The summary card shows "Module N of M", the percentage toward the next level, Done · Now · Next, and a **Continue** button. Nothing is locked; the level-up test gate is informational only. Every module lists supporting practice.
- **Beginner home** (level A2 or below, or no level): one Next Step card, at most two secondary cards, and everything else under "Explore more". B1 and above keep the classic home.
- **Onboarding** with three choices on the first screen: starting from zero, knowing a little (take a test first), or already fluent (pick a level).
- **Lesson pages**: estimated reading time, a "Why this matters" box (only when the content provides it), touchable glossary terms (`{{term|explanation}}`), step-by-step diagrams (```` ```langkah ```` blocks), normal and slow audio for English sentences, a Copy button, and a Next link.
- **Words hub (`/kata`)**: one focus block for review (the number of due words and an "Ulang N kata" button, or an honest "nothing to review" note), then a compact list: Saved, Core Vocabulary, Dictionary, Idioms and Glossary, plus the word tools. Vocab Lab, Grammar and Teks are tabs of the same hub.
- **Search in lessons**: Ctrl+K has a mode that searches lesson and unit titles and bodies.
- **Mascot Kala**: hand-made SVG illustrations in `public/illustrations/` (animations stop under `prefers-reduced-motion`), plus a **five-step first-run tour** that is saved per account and can be replayed from the Help Center.

### 3b. Rooms, course, modules, and guided practice
- **Learning rooms** group features by goal: Room I (basics), Room II (literature), Room III (translation), plus Collection and Community. Every feature remains; rooms only make things easier to find.
- **Basic Course**: themed units at levels A0–A2 with ordered steps; the next unit is suggested, never locked.
- **Study Modules**: full lessons per subject (explanation, examples, exercises, summary, task) for self-study. Content is written as drafts and appears only after an admin reviews and publishes it.
- **Skimming & Scanning practice** with an optional timer.
- **Practice for Indonesian speakers**: Common Mistakes, Sound Pairs, and Daily Phrases.
- **Grammar**: A1–B1 topics plus advanced literary topics at B2–C1 (inversion, subjunctive, participle clauses).
- **Translation Workspace**: segment-by-segment projects with technique annotations, AI editing suggestions for Indonesian text (AI only proposes; the text changes after you press Apply), and project statistics with formulas and excluded data.

### 3c. Feature search
- Press **Ctrl+K** (Cmd+K on Mac) or **/** on any page to open search, then type a word such as "dictionary", "skimming", or "translation". Arrow keys choose, Enter opens, Esc closes, Tab switches between **Features** and **Search in lessons**.
- The Search button is also in the sidebar and top bar; on phones use the search box on the Menu page.
- The index is generated from the menu and room structure (`lib/feature-search.ts`), so any feature registered in the menu is searchable. The Course and Study Modules stay hidden from results until they are switched on.

### 4. Help and automatic guidance (Settings)
- **Help Center (`/help`)**: searchable FAQ, feature guides, a "Replay the first-run tour" button, and chat with Liter AI.
- **Liter AI**: answers how-to questions about the app. Its page list is generated from the menu, so links always point at real pages. Admins pick the AI model through Feature Routing.
- Notifications and confirmations use SweetAlert2: toasts for results, dialogs for risky actions.
- Reading preferences, interface settings (including micro-animations), and help access sync automatically.
- Responsive UI with an automatic bottom navigation bar on mobile.

### 5. Liter AI (reading companion)
- Works automatically on every reading page and gives contextual explanations without copying text.
- Writing evaluation and grammar analysis run instantly in the background.

### 6. Learning path
- Reading and practice recommendations follow the placement test and your CEFR level per skill.

### 7. Vocabulary Bank, Lexicon, and spaced repetition
- Save any vocabulary you meet while reading.
- **Idiom Library and Glossary Builder**: English idioms with contextual translations, and custom glossaries per book.
- **Cultural Context Library**: manage historical and mythological references that are tracked automatically inside texts.
- **Interactive flashcards and unified SRS**: 3D flashcards on the SM-2 algorithm with four study modes (Standard, Context, Dictation, Listening) and **personalized error-based priority** for words you often get wrong.
- **Contextual Review Mode** shows the full literary paragraph (with a "Re-read Chapter" deep link) during review.
- **Pre-reading vocabulary preview**: study 8–12 key words before a text (can be switched off in Settings).
- Vocabulary growth statistics and charts.

### 8. Community, forum, and networking
- **Reading Clubs**, **Community Annotations**, **Reader Network and Direct Messages**.
- **CEFR level per skill** is computed from real evidence (exercises, tests, writing) and raised through a level-up test. There are no points, rankings, or streaks.
- **Roles and user management** (User, Curator, Moderator, Admin) with an admin panel.

### 9. Advanced analytics and privacy
- Reading time tracking, weak-area detection, full CSV export (vocabulary, reading history, translation submissions), privacy controls with permanent account deletion, and an admin-only developer mode.

### 10. Dashboard and profile
- **Dashboard (`/dashboard`)**: statistics, growth chart, and the next suggested step (the beginner layout described above for A2 and below).
- **Profile (`/profile`)**: avatar, CEFR level per skill, vocabulary count, public portfolio.

### 11. English Lab (general English)
- **Everyday Grammar Clinic**, **Writing Challenge**, **Interactive Flashcards (now the Kartu format of Vocab Lab)**, **Dialogue Simulator** (8 real-world scenarios with scoring), **Listening Comprehension Test** (CEFR A1–B2, your own audio files), and **Modern Slang Decoder**.

### 12. Placement test and level-up test
- **Placement Test**: a short adaptive test (reading, listening, grammar, vocabulary) that recommends a CEFR level.
- **Level-up Test**: a short server-graded test that raises a CEFR level per skill, without points or rankings.

---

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
