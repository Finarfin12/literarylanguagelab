// lib/mcp/auth.ts
// Token akses pribadi untuk MCP admin. Token mentah hanya tampil sekali saat dibuat; yang disimpan hanya hash SHA-256.
// Fungsi di sini murni (diuji); akses DB ada di app/api/mcp/route.ts dan admin/mcp/actions.ts.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const TOKEN_PREFIX = "lllmcp_";
export const TOKEN_LIFETIMES_DAYS = [7, 30, 90, 365] as const;
export const MAX_ACTIVE_TOKENS_PER_ADMIN = 10;
export const RATE_LIMIT_PER_MINUTE = 60;

export function generateToken(): string {
  return TOKEN_PREFIX + randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function hashesEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Ambil token dari "Authorization: Bearer <token>"; null bila format salah. */
export function parseBearer(header: string | null | undefined): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(header || "");
  if (!m || !m[1].startsWith(TOKEN_PREFIX) || m[1].length > 200) return null;
  return m[1];
}

export interface TokenRow {
  id: string;
  user_id: string;
  expires_at: string | null;
  revoked_at: string | null;
}

export type AuthDecision = { ok: true } | { ok: false; status: 401 | 403; message: string };

/** Putuskan apakah token boleh dipakai. `role` = peran pemilik token di profiles. */
export function evaluateToken(row: TokenRow | null, role: string | null | undefined, now = new Date()): AuthDecision {
  if (!row) return { ok: false, status: 401, message: "Invalid access token." };
  if (row.revoked_at) return { ok: false, status: 401, message: "Access token has been revoked." };
  if (row.expires_at && new Date(row.expires_at).getTime() <= now.getTime()) return { ok: false, status: 401, message: "Access token has expired." };
  if (role !== "admin") return { ok: false, status: 403, message: "Token owner is not an administrator." };
  return { ok: true };
}

export function expiryFromDays(days: number, now = new Date()): string {
  return new Date(now.getTime() + days * 86_400_000).toISOString();
}

/** Mencegah DNS rebinding dari browser: bila ada header Origin, host-nya harus sama dengan host permintaan. */
export function originAllowed(origin: string | null, host: string | null): boolean {
  if (!origin) return true; // klien non-browser (Claude Desktop/Code, Codex, curl) tidak mengirim Origin
  try {
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}

// Hanya nama yang jelas berisi rahasia (api_key, token, secret, password, authorization); "feature_key" dan "max_tokens" tetap terbaca.
const SECRETISH = /(^|_)(api_?key|secret|password|authorization|token|bearer)($|_)/i;

/** Ringkasan argumen untuk audit: kunci rahasia disembunyikan, string panjang dipotong, ukuran total dibatasi. */
export function summarizeArgs(args: unknown, depth = 0): unknown {
  if (typeof args === "string") return args.length > 120 ? `${args.slice(0, 120)}… (${args.length} chars)` : args;
  if (Array.isArray(args)) {
    const head = args.slice(0, 5).map((a) => summarizeArgs(a, depth + 1));
    return args.length > 5 ? [...head, `… (${args.length} items)`] : head;
  }
  if (args && typeof args === "object") {
    if (depth > 3) return "{…}";
    return Object.fromEntries(Object.entries(args as Record<string, unknown>).slice(0, 20).map(([k, v]) => [k, SECRETISH.test(k) ? "[hidden]" : summarizeArgs(v, depth + 1)]));
  }
  return args;
}

/** Pembatas laju jendela geser per kunci (instance server; cukup untuk satu admin). */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return {
    /** true = boleh; false = kena batas. */
    take(key: string, now = Date.now()): boolean {
      const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      return true;
    },
    reset() {
      hits.clear();
    },
  };
}
