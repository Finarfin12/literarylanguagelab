// lib/mcp/oauth-consent.ts
// Logika halaman izin /oauth/authorize tanpa Next: page.tsx dan server action hanya mengambil sesi dan menampilkan hasilnya.
// Aturan: belum login -> /login?next=...; login tetapi bukan admin -> penolakan tanpa kode; klien atau redirect_uri tidak valid -> halaman galat tanpa redirect.

import type { SupabaseClient } from "@supabase/supabase-js";
import { approveAuthorization, buildRedirect, checkAuthorizeRequest, denyRedirect, type AuthorizeCheck, type AuthorizeParams } from "./oauth-core";
import { canWrite, type McpScope, type OriginInfo } from "./oauth";

export interface SessionUser {
  id: string;
  isAdmin: boolean;
}

export type ConsentView =
  | { kind: "login"; next: string }
  | { kind: "error"; message: string }
  | { kind: "forbidden" }
  | { kind: "redirect"; to: string }
  | { kind: "consent"; clientName: string; destination: string; scopes: McpScope[]; asksWrite: boolean };

export const PARAM_KEYS = ["response_type", "client_id", "redirect_uri", "scope", "state", "code_challenge", "code_challenge_method", "resource"] as const;

export function paramsFrom(source: Record<string, string | string[] | undefined> | FormData): AuthorizeParams {
  const out: Record<string, string> = {};
  for (const k of PARAM_KEYS) {
    const v = source instanceof FormData ? source.get(k) : source[k];
    const s = Array.isArray(v) ? v[0] : v;
    if (typeof s === "string" && s.length <= 2000) out[k] = s;
  }
  return out as AuthorizeParams;
}

/** Path + query halaman authorize, untuk `next` pada login. */
export function authorizePathWithQuery(params: AuthorizeParams): string {
  const q = new URLSearchParams();
  for (const k of PARAM_KEYS) {
    const v = (params as Record<string, string | undefined>)[k];
    if (v !== undefined) q.set(k, v);
  }
  return `/oauth/authorize?${q.toString()}`;
}

const destinationOf = (redirectUri: string) => {
  try {
    const u = new URL(redirectUri);
    return u.host || u.hostname;
  } catch {
    return redirectUri;
  }
};

/** Memutuskan apa yang ditampilkan saat GET /oauth/authorize. */
export async function evaluateConsent(supabase: SupabaseClient, params: AuthorizeParams, info: OriginInfo, user: SessionUser | null): Promise<ConsentView> {
  const check = await checkAuthorizeRequest(supabase, params, info);
  if (check.type === "page-error") return { kind: "error", message: check.message };
  if (check.type === "redirect-error") {
    return { kind: "redirect", to: buildRedirect(check.redirectUri, { error: check.error, error_description: check.description, state: check.state, iss: info.issuer }) };
  }
  if (!user) return { kind: "login", next: authorizePathWithQuery(params) };
  if (!user.isAdmin) return { kind: "forbidden" };
  return { kind: "consent", clientName: check.client.client_name, destination: destinationOf(check.redirectUri), scopes: check.scopes, asksWrite: canWrite(check.scopes) };
}

export type DecisionResult = { kind: "redirect"; to: string } | { kind: "error"; message: string } | { kind: "forbidden" } | { kind: "login"; next: string };

/** Memproses klik Izinkan/Tolak: semua parameter divalidasi ulang dari awal (field tersembunyi tidak dipercaya). */
export async function decideConsent(
  supabase: SupabaseClient,
  params: AuthorizeParams,
  info: OriginInfo,
  user: SessionUser | null,
  decision: { allow: boolean; allowWrite: boolean },
): Promise<DecisionResult> {
  const check: AuthorizeCheck = await checkAuthorizeRequest(supabase, params, info);
  if (check.type === "page-error") return { kind: "error", message: check.message };
  if (check.type === "redirect-error") {
    return { kind: "redirect", to: buildRedirect(check.redirectUri, { error: check.error, error_description: check.description, state: check.state, iss: info.issuer }) };
  }
  if (!user) return { kind: "login", next: authorizePathWithQuery(params) };
  if (!user.isAdmin) return { kind: "forbidden" };
  if (!decision.allow) return { kind: "redirect", to: denyRedirect(check, info) };
  const scopes: McpScope[] = check.scopes.filter((s) => s === "mcp:read" || decision.allowWrite);
  const out = await approveAuthorization(supabase, check, user.id, scopes, info);
  return out.ok ? { kind: "redirect", to: out.redirectTo } : { kind: "error", message: out.message };
}
