import { runAI } from "@/lib/ai/run";
import { ProviderError } from "@/lib/ai/providers/openai-compatible";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { MAX_SYNTAX_INPUT, parseSyntaxTokens, validSyntaxInput } from "@/lib/reader/syntax-contract";

const failure = (error: string, code: string, status: number, canRetry: boolean) =>
  NextResponse.json({ error, code, canRetry }, { status });

export async function POST(req: Request) {
  try {
    const authResult = await requireUser();
    if (authResult instanceof NextResponse) return authResult;
    let body: unknown;
    try { body = await req.json(); } catch { return failure("Teks tidak valid.", "INVALID_INPUT", 400, false); }
    const text = body && typeof body === "object" && !Array.isArray(body) ? (body as { text?: unknown }).text : undefined;
    if (typeof text === "string" && text.length > MAX_SYNTAX_INPUT) return failure("Bagian melebihi 6.000 karakter.", "INPUT_TOO_LONG", 413, false);
    if (!validSyntaxInput(text)) return failure("Teks harus berupa string yang tidak kosong.", "INVALID_INPUT", 400, false);
    const rateLimitRes = await checkRateLimit(authResult.user.id, "highlight-syntax");
    if (rateLimitRes) return rateLimitRes;

    const response = await runAI("highlight-syntax", {
      messages: [
        { role: "system", content: `Analyze English syntax at main-clause level, preserving subordinate clauses in context. Return exactly one JSON object {"tokens":[{"text":"exact source segment","role":"Subject"}]}. Valid roles are Subject, Verb, Object and Other. Each text must be a nonempty exact segment in source order. Include whitespace and punctuation in the segments to reconstruct the source. Other is neutral and legitimate: do not force every word or clause into SVO or invent an object for passive or intransitive verbs. Return only the JSON object, without markdown or commentary.` },
        { role: "user", content: text },
      ],
      temperature: 0.1, max_tokens: 2048, response_format: { type: "json_object" },
    }, { userId: authResult.user.id, singleAttempt: true, redactUsage: true });
    if (response.finishReason === "length") return failure("Hasil analisis terpotong. Coba lagi bagian ini.", "INVALID_ANALYSIS", 502, true);
    let data: unknown;
    try { data = JSON.parse(response.content); }
    catch { return failure("Format analisis tidak valid.", "PROVIDER_FORMAT_ERROR", 502, true); }
    const tokens = parseSyntaxTokens(data);
    if (!tokens) return failure("Hasil analisis tidak valid.", "INVALID_ANALYSIS", 502, true);
    return NextResponse.json({ tokens });
  } catch (error: unknown) {
    // No raw provider messages, book content or user identifiers in route diagnostics.
    if (error instanceof Error && (error.name === "TimeoutError" || error.message === "Timeout"))
      return failure("Layanan analisis melewati batas waktu.", "TIMEOUT", 504, true);
    if (error instanceof ProviderError && error.status === 400)
      return failure("Penyedia menolak format analisis.", "PROVIDER_FORMAT_ERROR", 502, true);
    return failure("Layanan analisis belum dapat dihubungi.", "UPSTREAM_UNAVAILABLE", 502, true);
  }
}
