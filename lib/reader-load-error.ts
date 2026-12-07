export type ReaderLoadError = { code: string; message: string; canRetry: boolean; retryAt: number | null };
export const BOOK_LOAD_MESSAGE = "Teks buku belum berhasil dimuat. Coba lagi sebentar lagi.";

export function retryAfterAt(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  if (/^\d+$/.test(value)) {
    const at = now + Number(value) * 1000;
    return Number.isSafeInteger(at) && at <= 8.64e15 ? at : null;
  }
  if (!/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value)) return null;
  const date = Date.parse(value);
  return Number.isFinite(date) && new Date(date).toUTCString() === value && date >= now ? date : null;
}

/** Server text and exception details are never rendered as arbitrary HTML/messages. */
export function readerResponseError(status: number, body: unknown, retryAfter: string | null, now = Date.now()): ReaderLoadError {
  const data = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const known = new Set(["DEADLINE_EXCEEDED", "UPSTREAM_UNAVAILABLE", "UPSTREAM_RATE_LIMITED", "RATE_LIMITED", "UPSTREAM_FORBIDDEN", "BOOK_NOT_FOUND", "INVALID_TEXT", "TEXT_TOO_LARGE", "INVALID_URL", "CLIENT_ABORTED"]);
  const code = status === 429 ? (data.code === "RATE_LIMITED" ? "RATE_LIMITED" : "UPSTREAM_RATE_LIMITED") : typeof data.code === "string" && known.has(data.code) ? data.code
    : status === 429 ? "UPSTREAM_RATE_LIMITED" : status === 403 || status === 401 ? "UPSTREAM_FORBIDDEN"
      : status === 404 ? "BOOK_NOT_FOUND" : "UPSTREAM_UNAVAILABLE";
  const messages: Record<string, string> = {
    UPSTREAM_FORBIDDEN: "Buku ini tidak dapat diakses dari sumber tersebut.",
    BOOK_NOT_FOUND: "Teks buku tidak ditemukan di sumber tersebut.",
    INVALID_TEXT: "Teks yang diterima tidak sesuai dengan buku ini. Kembali ke pencarian untuk memilih buku.",
    TEXT_TOO_LARGE: "Teks buku ini melebihi batas ukuran yang dapat dibaca.",
    INVALID_URL: "Alamat teks buku tidak valid.",
    UPSTREAM_RATE_LIMITED: "Terlalu banyak permintaan. Tunggu sebelum mencoba lagi.",
    RATE_LIMITED: "Terlalu banyak permintaan. Tunggu sebelum mencoba lagi.",
  };
  const allowed = ["DEADLINE_EXCEEDED", "UPSTREAM_UNAVAILABLE", "UPSTREAM_RATE_LIMITED", "RATE_LIMITED"].includes(code);
  return { code, message: messages[code] ?? BOOK_LOAD_MESSAGE,
    canRetry: allowed && data.canRetry !== false,
    retryAt: status === 429 ? retryAfterAt(retryAfter, now) : null };
}

export function mayRetry(error: ReaderLoadError | null, pending: boolean, now = Date.now()): boolean {
  if (!error?.canRetry || pending) return false;
  if (["UPSTREAM_RATE_LIMITED", "RATE_LIMITED"].includes(error.code) && error.retryAt === null) return false;
  return error.retryAt === null || now >= error.retryAt;
}

export class ReaderRequestError extends Error {
  readonly detail: ReaderLoadError;
  constructor(detail: ReaderLoadError) { super(detail.message); this.detail = detail; }
}

export async function checkedReaderJson(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ReaderRequestError(readerResponseError(response.status, body, response.headers.get("Retry-After")));
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ReaderRequestError({ code: "INVALID_TEXT", message: "Format teks buku tidak dapat dibaca.", canRetry: false, retryAt: null });
  return body as Record<string, unknown>;
}
