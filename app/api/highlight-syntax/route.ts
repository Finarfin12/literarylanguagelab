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
        { role: "system", content: `Analyze English syntax in main and subordinate clauses. Return exactly one JSON object {"tokens":[{"text":"exact source segment","role":"Subject"}]}. Roles:
- Subject: the actor or topic of a main or subordinate clause.
- Verb: main verbs with their auxiliaries, and linking verbs. Keep compound, catenative and infinitival passive verb phrases together as one Verb (came to be called, began to understand, was made to wait).
- Object: direct or indirect objects only.
- Complement: subject complements after linking verbs, and object complements or names after verbs such as call, name, make or become. In "called myself Pip", myself is Object and Pip is Complement.
- Modifier: prepositional phrases, opening participial or absolute constructions, and adverbials of time, place or manner.
- Connector: coordinating or subordinating conjunctions and discourse markers.
- Other: standalone punctuation, whitespace and anything outside the six roles above.
Example for "Although tired, she walked to the station, and her brother followed.": {"tokens":[{"text":"Although","role":"Connector"},{"text":" ","role":"Other"},{"text":"tired","role":"Modifier"},{"text":", ","role":"Other"},{"text":"she","role":"Subject"},{"text":" ","role":"Other"},{"text":"walked","role":"Verb"},{"text":" ","role":"Other"},{"text":"to the station","role":"Modifier"},{"text":", ","role":"Other"},{"text":"and","role":"Connector"},{"text":" ","role":"Other"},{"text":"her brother","role":"Subject"},{"text":" ","role":"Other"},{"text":"followed","role":"Verb"},{"text":".","role":"Other"}]}
Example for "I called myself Pip, and came to be called Pip.": {"tokens":[{"text":"I","role":"Subject"},{"text":" ","role":"Other"},{"text":"called","role":"Verb"},{"text":" ","role":"Other"},{"text":"myself","role":"Object"},{"text":" ","role":"Other"},{"text":"Pip","role":"Complement"},{"text":", ","role":"Other"},{"text":"and","role":"Connector"},{"text":" ","role":"Other"},{"text":"came to be called","role":"Verb"},{"text":" ","role":"Other"},{"text":"Pip","role":"Complement"},{"text":".","role":"Other"}]}
Each text must be a nonempty exact segment in source order, and the segments including whitespace and punctuation must reconstruct the source. Do not invent an object for passive or intransitive verbs. Return only the JSON object, without markdown or commentary.` },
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
