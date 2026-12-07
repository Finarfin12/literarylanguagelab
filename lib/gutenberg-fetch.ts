/** Bounded Gutenberg transport. No fallback or cache policy. */
export const GUTENBERG_LIMITS = Object.freeze({
  attemptMs: 8_000, totalMs: 20_000, attempts: 3, redirects: 3, requests: 12,
  fullBytes: 16_777_216, metadataBytes: 8_192, characters: 6_000_000,
});

type Phase = "headers" | "body" | "parse" | "backoff";
type Code = "DEADLINE_EXCEEDED" | "UPSTREAM_UNAVAILABLE" | "UPSTREAM_RATE_LIMITED"
  | "UPSTREAM_FORBIDDEN" | "BOOK_NOT_FOUND" | "INVALID_TEXT" | "TEXT_TOO_LARGE"
  | "INVALID_URL" | "CLIENT_ABORTED";

export class GutenbergFetchError extends Error {
  readonly code: Code;
  readonly status: number;
  readonly canRetry: boolean;
  readonly retryAfter?: string;
  constructor(code: Code, retryAfter?: string) {
    super("Teks buku belum berhasil dimuat. Coba lagi sebentar lagi.");
    this.name = "GutenbergFetchError";
    this.code = code;
    this.status = ({ DEADLINE_EXCEEDED: 504, UPSTREAM_UNAVAILABLE: 502,
      UPSTREAM_RATE_LIMITED: 429, UPSTREAM_FORBIDDEN: 403, BOOK_NOT_FOUND: 404,
      INVALID_TEXT: 502, TEXT_TOO_LARGE: 413, INVALID_URL: 400, CLIENT_ABORTED: 499 })[code];
    this.canRetry = ["DEADLINE_EXCEEDED", "UPSTREAM_UNAVAILABLE", "UPSTREAM_RATE_LIMITED"].includes(code);
    this.retryAfter = retryAfter;
  }
}

export interface FetchTrace {
  attempt: number; requests: number; redirects: number; phase: Phase;
  elapsedMs: number; upstreamStatus?: number; errorCode?: Code;
}

/** Injectable runtime for deterministic tests; production callers use defaults. */
export interface GutenbergRuntime {
  fetch: typeof fetch;
  now: () => number;
  wallNow: () => number;
  random: () => number;
  setTimer: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimer: (timer: ReturnType<typeof setTimeout>) => void;
}
const runtimeDefaults: GutenbergRuntime = {
  fetch: (...args) => fetch(...args), now: () => performance.now(), wallNow: () => Date.now(),
  random: () => Math.random(), setTimer: (fn, ms) => setTimeout(fn, ms), clearTimer: clearTimeout,
};

/** Only the current cache resource and its official text alias, for this ID. */
export function validateGutenbergTextUrl(value: string, bookId: string): string {
  try {
    if (!/^[1-9]\d*$/.test(bookId)) throw new Error();
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash
      || !["www.gutenberg.org", "gutenberg.org"].includes(url.hostname)
      || ![`/cache/epub/${bookId}/pg${bookId}.txt`, `/ebooks/${bookId}.txt.utf-8`].includes(url.pathname)) {
      throw new Error();
    }
    return url.href;
  } catch { throw new GutenbergFetchError("INVALID_URL"); }
}

export function validRetryAfter(value: string | null, now = Date.now()): string | undefined {
  if (!value) return undefined;
  if (/^\d+$/.test(value) && Number.isSafeInteger(Number(value))) return value;
  // HTTP-date, not Date.parse's permissive interpretation of arbitrary text.
  if (/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value)
    && Date.parse(value) >= now && new Date(Date.parse(value)).toUTCString() === value) return value;
  return undefined;
}

const retryStatuses = new Set([408, 500, 502, 503, 504]);
const redirectStatuses = new Set([301, 302, 303, 307, 308]);
const resetCodes = new Set(["ECONNRESET", "ETIMEDOUT", "EPIPE", "UND_ERR_SOCKET", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_BODY_TIMEOUT"]);
function isNetworkReset(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; cause?: { code?: string } };
  return resetCodes.has(e.code ?? "") || resetCodes.has(e.cause?.code ?? "");
}

export interface GutenbergReadOptions<T> {
  bookId: string;
  mode: "full" | "metadata";
  signal?: AbortSignal;
  /** Synchronous parser/validator, timed within the total budget. No async work. */
  parse: (text: string, context: { partial: boolean }) => T;
  validateHeaders?: (response: Response) => void;
  runtime?: Partial<GutenbergRuntime>;
  trace?: (event: FetchTrace) => void;
}

export interface GutenbergReadResult<T> {
  value: T; attempts: number; requests: number; elapsedMs: number;
  bytes: number; partial: boolean;
}

/** Reads and decodes before disposing the attempt timer. Parse counts toward total time.
 * The caller validates headers and Gutenberg identity/end markers.
 * Synchronous CPU work cannot be interrupted, but an over-budget parse never succeeds.
 */
export async function readGutenbergText<T>(source: string, options: GutenbergReadOptions<T>): Promise<GutenbergReadResult<T>> {
  const r = { ...runtimeDefaults, ...options.runtime };
  const sourceUrl = validateGutenbergTextUrl(source, options.bookId);
  const started = r.now();
  const deadline = started + GUTENBERG_LIMITS.totalMs;
  let requests = 0;
  let phase: Phase = "headers";
  const elapsed = () => r.now() - started;
  const check = () => {
    if (options.signal?.aborted) throw new GutenbergFetchError("CLIENT_ABORTED");
    if (r.now() >= deadline) throw new GutenbergFetchError("DEADLINE_EXCEEDED");
  };
  const emit = (event: FetchTrace) => { options.trace?.(event); };
  for (let attempt = 1; attempt <= GUTENBERG_LIMITS.attempts; attempt++) {
    check();
    if (attempt > 1) {
      phase = "backoff";
      const delay = (attempt === 2 ? 250 : 750) + Math.floor(Math.max(0, Math.min(0.999999, r.random())) * 101);
      if (r.now() + delay >= deadline) throw new GutenbergFetchError("DEADLINE_EXCEEDED");
      try {
        await new Promise<void>((resolve, reject) => {
          const abort = () => { r.clearTimer(timer); options.signal?.removeEventListener("abort", abort); reject(new GutenbergFetchError("CLIENT_ABORTED")); };
          const timer = r.setTimer(() => { options.signal?.removeEventListener("abort", abort); resolve(); }, delay);
          options.signal?.addEventListener("abort", abort, { once: true });
          if (options.signal?.aborted) abort();
        });
        check();
      } catch (error) {
        const failure = options.signal?.aborted ? new GutenbergFetchError("CLIENT_ABORTED") : new GutenbergFetchError("DEADLINE_EXCEEDED");
        emit({ attempt: attempt - 1, requests, redirects: 0, phase, elapsedMs: elapsed(), errorCode: failure.code });
        throw error instanceof GutenbergFetchError ? error : failure;
      }
    }
    const controller = new AbortController();
    const attemptDeadline = Math.min(deadline, r.now() + GUTENBERG_LIMITS.attemptMs);
    let timedOut = false;
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    let response: Response | undefined;
    let redirects = 0;
    let status: number | undefined;
    let retry = false;
    const abortClient = () => controller.abort(new GutenbergFetchError("CLIENT_ABORTED"));
    const timer = r.setTimer(() => { timedOut = true; controller.abort(new GutenbergFetchError("DEADLINE_EXCEEDED")); }, attemptDeadline - r.now());
    options.signal?.addEventListener("abort", abortClient, { once: true });
    // Race also bounds test/custom transports that do not reject promptly on abort.
    let removeAbort = () => {};
    const aborted = new Promise<never>((_, reject) => {
      const listener = () => reject(controller.signal.reason);
      controller.signal.addEventListener("abort", listener, { once: true });
      removeAbort = () => controller.signal.removeEventListener("abort", listener);
    });
    const bounded = <V>(work: Promise<V>) => Promise.race([work, aborted]);
    const checkAttempt = () => {
      check();
      if (timedOut || r.now() >= attemptDeadline) throw new GutenbergFetchError("DEADLINE_EXCEEDED");
    };
    try {
      checkAttempt();
      if (options.signal?.aborted) abortClient();
      let current = sourceUrl;
      for (;;) {
        phase = "headers";
        checkAttempt();
        if (requests >= GUTENBERG_LIMITS.requests) throw new GutenbergFetchError("UPSTREAM_UNAVAILABLE");
        requests++;
        const pending = r.fetch(current, {
          redirect: "manual", signal: controller.signal,
          // Deliberately uncached transport: phase 2 must preserve the route's success cache.
          cache: "no-store",
          headers: { Accept: "text/plain", ...(options.mode === "metadata" ? { Range: "bytes=0-8191" } : {}) },
        });
        // A late custom transport response must not leave an unowned body behind.
        void pending.then(res => { if (controller.signal.aborted) void res.body?.cancel().catch(() => {}); }, () => {});
        response = await bounded(pending);
        checkAttempt();
        status = response.status;
        if (!redirectStatuses.has(status)) break;
        const location = response.headers.get("location");
        if (!location || redirects >= GUTENBERG_LIMITS.redirects) throw new GutenbergFetchError("INVALID_URL");
        let destination: string;
        try { destination = new URL(location, current).href; } catch { throw new GutenbergFetchError("INVALID_URL"); }
        current = validateGutenbergTextUrl(destination, options.bookId);
        if (response.body) await bounded(response.body.cancel());
        response = undefined;
        redirects++;
      }
      if (!response.ok) {
        retry = retryStatuses.has(status!);
        throw new GutenbergFetchError(status === 429 ? "UPSTREAM_RATE_LIMITED"
          : status === 401 || status === 403 ? "UPSTREAM_FORBIDDEN"
          : status === 404 ? "BOOK_NOT_FOUND" : "UPSTREAM_UNAVAILABLE",
        status === 429 ? validRetryAfter(response.headers.get("retry-after"), r.wallNow()) : undefined);
      }
      phase = "body";
      options.validateHeaders?.(response);
      const cap = options.mode === "metadata" ? GUTENBERG_LIMITS.metadataBytes : GUTENBERG_LIMITS.fullBytes;
      const length = response.headers.get("content-length");
      if (options.mode === "full" && length && /^\d+$/.test(length) && Number(length) > cap) throw new GutenbergFetchError("TEXT_TOO_LARGE");
      if (!response.body) throw new GutenbergFetchError("INVALID_TEXT");
      reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8", { fatal: true });
      const pieces: string[] = [];
      let bytes = 0;
      let characters = 0;
      let partial = false;
      for (;;) {
        checkAttempt();
        const chunk = await bounded(reader.read());
        checkAttempt();
        if (chunk.done) {
          try { pieces.push(decoder.decode()); } catch { throw new GutenbergFetchError("INVALID_TEXT"); }
          characters += pieces[pieces.length - 1].length;
          break;
        }
        if (options.mode === "full" && bytes + chunk.value.byteLength > cap) throw new GutenbergFetchError("TEXT_TOO_LARGE");
        const take = Math.min(chunk.value.byteLength, cap - bytes);
        let decoded: string;
        try { decoded = decoder.decode(chunk.value.subarray(0, take), { stream: true }); }
        catch { throw new GutenbergFetchError("INVALID_TEXT"); }
        pieces.push(decoded);
        characters += decoded.length;
        bytes += take;
        if (characters > GUTENBERG_LIMITS.characters) throw new GutenbergFetchError("TEXT_TOO_LARGE");
        if (options.mode === "metadata" && bytes === cap) {
          // No flush at a byte cap: a trailing multibyte prefix is not corrupt UTF-8.
          partial = true;
          await bounded(reader.cancel());
          break;
        }
      }
      if (characters > GUTENBERG_LIMITS.characters) throw new GutenbergFetchError("TEXT_TOO_LARGE");
      checkAttempt();
      phase = "parse";
      const text = pieces.join("");
      if (!text.trim()) throw new GutenbergFetchError("INVALID_TEXT");
      check();
      const value = options.parse(text, { partial });
      check();
      emit({ attempt, requests, redirects, phase, elapsedMs: elapsed(), upstreamStatus: status });
      return { value, attempts: attempt, requests, elapsedMs: elapsed(), bytes, partial };
    } catch (error) {
      let failure: GutenbergFetchError;
      if (options.signal?.aborted) failure = new GutenbergFetchError("CLIENT_ABORTED");
      else if (timedOut || r.now() >= deadline || (error instanceof GutenbergFetchError && error.code === "DEADLINE_EXCEEDED")) {
        failure = new GutenbergFetchError("DEADLINE_EXCEEDED"); retry = true;
      } else if (error instanceof GutenbergFetchError) failure = error;
      else if (phase !== "parse" && isNetworkReset(error)) { failure = new GutenbergFetchError("UPSTREAM_UNAVAILABLE"); retry = true; }
      else { failure = new GutenbergFetchError(phase === "parse" ? "INVALID_TEXT" : "UPSTREAM_UNAVAILABLE"); retry = false; }
      emit({ attempt, requests, redirects, phase, elapsedMs: elapsed(), upstreamStatus: status, errorCode: failure.code });
      if (!retry || attempt === GUTENBERG_LIMITS.attempts || r.now() >= deadline || options.signal?.aborted) throw failure;
    } finally {
      // cancel() is initiated but never awaited without a bound: hostile sources may hang.
      controller.abort();
      if (reader) {
        void reader.cancel().catch(() => {});
        reader.releaseLock();
      } else if (response?.body) void response.body.cancel().catch(() => {});
      removeAbort();
      r.clearTimer(timer);
      options.signal?.removeEventListener("abort", abortClient);
    }
  }
  throw new GutenbergFetchError("UPSTREAM_UNAVAILABLE");
}
