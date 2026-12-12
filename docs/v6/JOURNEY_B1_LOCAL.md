# Journey B1: local PostgreSQL implementation

Scope: three pilot lessons, four atomic service-only RPCs, one read-only readiness RPC and one isolated schema. Phase C prepares v0.5.33; application deployment remains subject to PR review. No production account or user data is needed for B1.

## Persistence boundary

`JourneyRepository` is a union: the existing callback fixture and an atomic-command repository. The real adapter uses `JourneyRpcTransport.call`, whose promise resolves only after the RPC transaction commits. It never labels multiple Supabase CRUD HTTP requests as a transaction. Resume returns PostgreSQL's winning UUID. Private-read and record are separate transactions by design: record repeats all authorization, publication and key-version checks under locks. Stale editions return 409, without selecting a different revision or silently retrying.

The adapter reconstructs and validates the private key through the existing grader validator, verifies the canonical SHA256 of manifest and ordered private keys, grades on the trusted server, then sends a minimal evaluation to the locked record RPC. Only public whitelist projections cross HTTP. Rationale for one recorded/revealed activity is intentionally public feedback; the private catalog and full option rationales never are.

Runtime requires the existing server Supabase configuration. Missing configuration returns null. `enabledJourneyForLesson` takes the authenticated page actor and calls the read-only `public.journey_readiness_v1` RPC (`0041_journey_readiness.sql`, `STABLE SECURITY DEFINER`, `service_role` only, `SET search_path = pg_catalog`, 5-second application timeout) to verify the published revision and expected SHA256 `key_version` without creating any session or exposing private keys. Opening a lesson via GET/HEAD/RSC/prefetch never writes to `journey_sessions` or `journey_activity_results`. The client renders an explicit **Mulai latihan** button that triggers the first `POST /api/lesson-journey/session` request; retries and concurrent clicks reuse the server-selected UUID. All four `/api/lesson-journey/*` endpoints enforce authentication, origin/CSRF checks, and a fresh server-side `modul_belajar` feature flag gate (`503 PILOT_UNAVAILABLE` when disabled), while keeping the complete reading always accessible. No private schema exposure or direct service-role table grant is added.

## Seed

The active source manifests use `pilot-r2-20261212`. The parser accepts both historical `b0-rN-YYYYMMDD` and reviewed `pilot-rN-YYYYMMDD` names; exact publication, ownership and canonical hash checks still decide availability. Retired revisions are never silently reused.

Offline SQL exports use `scripts/lib/journey-seed-sql.mjs`: `expected_display` and explanations are PostgreSQL text, while prompts, answers and rationale maps are JSONB. A JSON cast on a text display preserves JSON quotes and is invalid even when the declared hash matches. `tests/journey-seed-sql.test.mts` covers the literal boundary; real PostgreSQL recovery tests additionally compare every field with the authoring catalog independently of the exporter. A recovery must lock usage, revision and key tables in a consistent order before checking zero usage, retain immutable history, verify exact old IDs/content, and recheck complete new artifacts before COMMIT. Any drift, timeout or ambiguous result stops execution for readback rather than blind retry.

The administrator seed validates all three original reading-section manifests and all nine grader shapes. `key_version` hashes the canonical complete `{manifest, keys}` artifact, including the expected display from the existing grader. Changed published artifacts are rejected, never overwritten. Publication holds the revision row lock, inserts keys while draft, and publishes in one transaction. `--retire` requires exact reviewed hashes/key counts, retains referenced history and never re-publishes a retired edition.

The CLI does not load environment files or log private keys/credentials. Set `JOURNEY_DATABASE_URL` securely in the executing environment. Remote hosts additionally require `--allow-remote` and a separately approved phase C operation. This is a guard, not production authorization.

```powershell
node scripts/seed-lesson-journey-pilot.mjs --dry-run
node scripts/seed-lesson-journey-pilot.mjs
node scripts/seed-lesson-journey-pilot.mjs --retire
```

## Local verification

`pg` and `@types/pg` are development-only test/administrator CLI dependencies. Runtime continues to use the existing Supabase client. The PostgreSQL test accepts only loopback, creates a unique disposable database, installs `tests/sql/journey/setup.sql` and migration 0040, seeds the pilots, runs real independent backend connections and drops the database after SQL zero-count cleanup. The prerequisites are a deliberately small reconstructed subset, not a claim of full Supabase or production schema parity. Without an explicit local test URL the database suite prints SKIP.

```powershell
$env:JOURNEY_TEST_DATABASE_URL='postgresql://postgres@127.0.0.1:55440/postgres'
$env:JOURNEY_EVIDENCE_DIR='C:\path\to\local-evidence'
node --no-warnings tests/lesson-journey-postgres.test.mts .
npm test
npm run lint
npm run build
```

Use an isolated local PostgreSQL cluster, never a production connection. All synthetic email addresses use `@example.test`; no SMTP or AI calls occur. Container/volume removal and a final inventory are still required outside the database suite. The suite verifies rollback after INSERT/UPDATE and an actual deferred COMMIT error, owner-only reads, denied RPC/direct writes, immutability, both answer/reveal lock orders, JSONB replay, finish/restart and unchanged legacy row/schema/ACL/index/constraint/trigger fingerprints.

B1 screenshots use temporary local fixture pages rendering the real `LessonJourney`, original lesson bodies and stylesheet against the local PostgreSQL adapter. These are component/page fixtures, not production-auth or PostgREST end-to-end evidence. Remove the fixture routes before the final build, and retain their source only in the evidence directory for reproduction. No test bypass may enter the final diff.

## Remaining production checks

Phase C must separately verify the correct project's published lesson status/CEFR, migration base/default privileges, PostgREST exposed schemas and service RPC behavior, seed hashes/counts, deployment contents and authenticated runtime behavior. Local PASS does not attest those properties. The migration must precede client merge/deploy. No B1 implementation touches legacy exercises policies, evidence, SRS, CEFR or lesson completion.
