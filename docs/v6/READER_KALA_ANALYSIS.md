# Reader Kala and compact analysis (0.5.36)

The reader uses one in-place question entry backed by the existing Kala chat
endpoint, access checks, rate limit, conversation tables and history page.
The compact panel stays mounted after its first opening. Closing or minimizing
does not reset the chat while the reader remains open. Current visible reading
blocks supply a bounded excerpt at send time; no automatic AI request is made.

`passage` is accepted only after the server resolves an authorized text context.
For Gutenberg, an existing reading session owned by the signed-in reader is
required. Control characters are removed and the excerpt is capped at 3,000
characters, quoted as untrusted data, and never persisted in chat context.
Saved context continues to contain the existing title and opening summary.
Removing the context chip prevents later excerpt submission.

The detail parser asks for compact token surfaces and tree identities. The
server supplies sequential token IDs, exact UTF-16 positions and constituent
spans, then calls the unchanged strict validator. It refuses skipped characters,
normalization, invented morpheme splits, invalid Unicode boundaries and malformed
trees. Generated linguistic claims remain explicitly labelled as uncertain.
The external `morphosyntax-v1` response and legacy parser are unchanged.

The adapter forwards low reasoning effort only for GPT-OSS model IDs. There is
still one attempt, a 4,096-token output ceiling and a 20-second detail deadline;
the route allows 30 seconds. No model routing or provider configuration changes.
Output truncation and oversize map to `422 too_long`, rate limits to `429`,
timeouts to `504`, and transient upstream failures to `502`. Invalid structures
are not offered a blind retry. No raw sentence or provider error is logged.

## Verification boundary

Unit tests cover reviewed-example offset roundtrips, repeated words, contractions,
Unicode, invalid trees, provider parameters, cache/one-attempt rules, client error
behavior and authorized passage handling without persisting excerpts. Local
Supabase Auth/PostgREST and a deterministic provider fixture exercise HTTP and
the real reader, Kala history, Sentence Architect and Grammar Clinic in a browser.
These fixtures do not establish production model success or token usage.

Release acceptance also requires five actual Great Expectations sentences on the
configured production model, including one with “memorable”, measured before and
after, plus a short English and Indonesian sentence. Record actual finish reasons
when observed; an older usage-log row at 4,096 tokens alone does not prove its
finish reason. Keep this live-provider gate open until measured. No schema
migration or production content seed is required for this change.
