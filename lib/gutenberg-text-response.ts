import { buildReadableBlocks } from "./book-blocks.ts";
import { GutenbergFetchError, readGutenbergText, type FetchTrace, type GutenbergRuntime } from "./gutenberg-fetch.ts";
import { gutenbergSource, validateGutenbergText, validateTextHeaders } from "./gutenberg-text-validation.ts";

export const BOOK_SUCCESS_CACHE = "public, max-age=86400, stale-while-revalidate=604800";
export interface GutenbergLog {
  bookId: string | null; sourceKind: "gutenberg";
  phase: FetchTrace["phase"]; attempt: number; elapsedMs: number;
  upstreamStatus?: number; errorCode?: string;
}

/** No new application cache: the existing HTTP success cache owns HIT/MISS/stale policy. */
export async function gutenbergTextResponse(req: Request, dependencies: {
  runtime?: Partial<GutenbergRuntime>;
  log?: (event: GutenbergLog) => void;
} = {}): Promise<Response> {
  let bookId: string | null = null;
  let traced = false;
  const log = dependencies.log ?? (event => console.info("gutenberg_text", event));
  try {
    const query = new URL(req.url).searchParams;
    const source = gutenbergSource(query.get("url"));
    bookId = source.bookId;
    const metadata = query.get("meta") === "1";
    const result = await readGutenbergText(source.url, {
      bookId, mode: metadata ? "metadata" : "full", signal: req.signal,
      runtime: dependencies.runtime,
      validateHeaders: response => validateTextHeaders(response, metadata),
      parse: (text, context) => {
        const header = validateGutenbergText(text, source.bookId, metadata, context.partial);
        if (metadata) return Response.json(header, { headers: { "Cache-Control": BOOK_SUCCESS_CACHE } });
        const blocks = buildReadableBlocks(text);
        if (!blocks.length) throw new GutenbergFetchError("INVALID_TEXT");
        return Response.json({ blocks, title: header.title, author: header.author }, { headers: { "Cache-Control": BOOK_SUCCESS_CACHE } });
      },
      trace: event => {
        traced = true;
        // Pick fields explicitly: no source URL, body, IP, exception text or query.
        log({ bookId, sourceKind: "gutenberg", phase: event.phase, attempt: event.attempt,
          elapsedMs: event.elapsedMs, upstreamStatus: event.upstreamStatus, errorCode: event.errorCode });
      },
    });
    return result.value;
  } catch (error) {
    const failure = error instanceof GutenbergFetchError ? error : new GutenbergFetchError("UPSTREAM_UNAVAILABLE");
    if (!traced) log({ bookId, sourceKind: "gutenberg", phase: "headers", attempt: 0, elapsedMs: 0, errorCode: failure.code });
    return Response.json({ error: failure.message, code: failure.code, canRetry: failure.canRetry }, {
      status: failure.status,
      headers: { "Cache-Control": "no-store", ...(failure.retryAfter ? { "Retry-After": failure.retryAfter } : {}) },
    });
  }
}
