# Local morphosyntax candidate M1

Status: local implementation above the E1 lesson expansion, pending review. No cloud writes, schema changes, push, PR or deployment are part of M1. Package version remains 0.5.33. E1's proposed 0.5.34 release must be reconciled before choosing the later M1 release version; do not publish two changes under conflicting versions.

## Existing flows and additions

The existing `/api/parse-sentence` route retains its legacy request and two translation strategies, with structural response validation. The versioned detail request uses `{mode:"detail",schemaVersion:"morphosyntax-v1",text,language,selected?}`. It uses the same provider registry and `runAI`, with one attempt, a hard 4096 output-token ceiling, and a 20-second deadline including resolution. No provider, key, routing or environment configuration is changed in the application.

Detail output preserves the exact source and UTF16 grapheme boundaries. Word POS, phrase category and clause functions have separate fields. Constituents form an ordered forest with full token coverage, one parent, no cycles, and bounded alternative trees. Limits are 2000 input characters, 256 tokens, 512 total token/constituent nodes, depth 24 and 64 KiB UTF8 JSON. Unknown or irregular morphology has no invented surface parts. Morphological parts on regular tokens cover their real surface exactly. The old 5000-character parser request and independent 6000-character syntax highlight limit remain distinct.

Book lookup derives the selected occurrence from a DOM Range; the reading-position block index keeps its previous meaning. Word/sentence/account changes and navigation cancel stale detail responses. No detail request runs merely because a component renders. The memory cache holds at most 16 entries for 15 minutes, keyed by actor, source, language and schema. Neither source nor analysis is persisted in a new database table. Detail requests do not insert tool activity, score, progress or skill evidence. Existing rate-limit and usage accounting remain in force, with sanitized usage metadata.

The shared panel displays morphology and clause functions first. Its tree and semantic HTML outline open locally without another provider call. Each node can expand/collapse using native keyboard controls. Alternatives, source labels and text roles do not depend on color. Long trees scroll within the panel. Generated results explicitly warn that schema validation does not establish linguistic correctness.

Grammar Clinic keeps its existing correction and scoring request. Original and corrected detail panels use the completed request snapshot separately; a known incorrect original is labelled limited. Opening either detail panel does not repeat correction or evidence recording.

## Reviewed teaching examples

Eighteen original, manually annotated examples cover agreement, modal auxiliaries, comparative inflection, derivation, irregular forms, contextual POS, phrasal versus directional meaning, contraction, coordination, subordination, passive, relative clause, two PP attachments and Indonesian voice/nonverbal predicates. The builder only computes offsets for authored tokens and trees; it is not a second parser. Review here means a documented internal editorial check, not external linguistic certification. The role/category decomposition is an explicit teaching convention, not a claim that all linguistic frameworks use the same tree.

The explicit module relevance map selects existing reading anchors. Public examples contain no graded answers. Existing immutable lesson manifests, private activities, revisions and legacy source bodies are not rewritten. Observation prompts link to existing lesson practice; they create no new authoritative grade, completion or evidence. Non-relevant lessons retain their existing material without a tree appendix.

Editorial references:

- Prefixes, suffixes and conversion: [Cambridge English Grammar Today](https://dictionary.cambridge.org/grammar/british-grammar/word-formation_2).
- Contextual multiword verb meaning: [Cambridge phrasal and multiword verbs](https://dictionary.cambridge.org/uk/grammar/british-grammar/verbs-phrasal-verbs).
- Passive subject and focus: [British Council active and passive voice](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/active-passive-voice).
- Indonesian POS conventions and voice features: [Universal Dependencies for Indonesian](https://universaldependencies.org/id/index.html). UD-inspired POS labels do not make this constituency teaching model a UD dependency parse. In the English contraction example, the UI deliberately preserves one surface token and explains its internal contraction.

## Verification and release boundaries

Use the M1 evidence report for actual PASS/FAIL/NOT RUN results. Fixture provider responses exercise the real local Auth/PostgREST/Next/provider-adapter path but do not prove a live model's linguistic quality. No paid or real-provider call is required for local acceptance. Production Auth smoke remains NOT RUN under the user's earlier decision; do not ask for credentials again. E1's response-side TCP-after-COMMIT gap was subsequently tested with a real local fault proxy and independent committed readback for session/answer/reveal/finish. Its separate evidence is under `Shared/lll-alur-v6/hasil/seluruh-modul-e1-tcp-20261213`; it does not establish production network behavior or a browser interruption flow.

Before any later release, review the complete diff, all test results, screenshots and cleanup SQL counts; reconcile E1 and main, then synchronize package/lock, both READMEs, help and changelog under one monotonic version. No new migration is needed for analysis-only examples.
