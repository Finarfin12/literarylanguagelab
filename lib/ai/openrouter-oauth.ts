// lib/ai/openrouter-oauth.ts
// OpenRouter OAuth PKCE (dokumentasi: https://openrouter.ai/docs/guides/overview/auth/oauth, dicek 5 Des 2026):
//   1. Arahkan admin ke https://openrouter.ai/auth?callback_url=<URL>&code_challenge=<S256>&code_challenge_method=S256
//   2. OpenRouter mengalihkan kembali ke callback_url dengan ?code=...
//   3. POST https://openrouter.ai/api/v1/auth/keys {code, code_verifier, code_challenge_method:"S256"} -> { key }
// Kode berlaku 10 menit. Fungsi di sini murni (fetch bisa disuntik) agar bisa diuji tanpa akun OpenRouter.

import { createHash, randomBytes } from "node:crypto";

export const OPENROUTER_AUTH_URL = "https://openrouter.ai/auth";
export const OPENROUTER_KEYS_URL = "https://openrouter.ai/api/v1/auth/keys";
export const PKCE_COOKIE = "lll_or_pkce";
export const PKCE_MAX_AGE_SECONDS = 10 * 60;

const base64url = (buf: Buffer) => buf.toString("base64url");

export function createCodeVerifier(): string {
  return base64url(randomBytes(32)); // 43 karakter, di dalam batas 43–128 RFC 7636
}

export function codeChallengeFor(verifier: string): string {
  return base64url(createHash("sha256").update(verifier).digest());
}

export function buildAuthorizationUrl(callbackUrl: string, verifier: string): string {
  const u = new URL(OPENROUTER_AUTH_URL);
  u.searchParams.set("callback_url", callbackUrl);
  u.searchParams.set("code_challenge", codeChallengeFor(verifier));
  u.searchParams.set("code_challenge_method", "S256");
  return u.toString();
}

export class OpenRouterOAuthError extends Error {}

const STATUS_MESSAGES: Record<number, string> = {
  400: "Permintaan tukar kode ditolak OpenRouter (kode atau code_verifier salah).",
  403: "Kode otorisasi tidak valid, sudah kedaluwarsa (10 menit), atau code_verifier tidak cocok. Mulai lagi dari tombol Hubungkan OpenRouter.",
  405: "OpenRouter menolak metode permintaan (405).",
};

/** Tukar kode otorisasi dengan API key. Kunci dikembalikan ke pemanggil dan TIDAK dicatat di log. */
export async function exchangeCodeForKey(
  code: string,
  verifier: string,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal
): Promise<string> {
  if (!/^[\w.~-]{4,512}$/.test(code)) throw new OpenRouterOAuthError("Kode otorisasi tidak valid.");
  let res: Response;
  try {
    res = await fetchImpl(OPENROUTER_KEYS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: "S256" }),
      redirect: "error",
      cache: "no-store",
      signal,
    });
  } catch {
    throw new OpenRouterOAuthError("Tidak bisa menghubungi OpenRouter.");
  }
  if (!res.ok) throw new OpenRouterOAuthError(STATUS_MESSAGES[res.status] ?? `OpenRouter menjawab ${res.status}.`);
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new OpenRouterOAuthError("Jawaban OpenRouter bukan JSON.");
  }
  const key = (body as { key?: unknown } | null)?.key;
  if (typeof key !== "string" || key.length < 8) throw new OpenRouterOAuthError("OpenRouter tidak mengembalikan API key.");
  return key;
}
