import { runAI } from "@/lib/ai/run";
import { guardAIRoute } from "@/lib/ai/guard";
import { getServiceClient } from "@/lib/ai/admin-client";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const guard = await guardAIRoute(req, { limitKey: "vocab-analysis", maxChars: 500, maxMessages: 5 });
    if (guard instanceof NextResponse) return guard;
    const { user, supabase, body } = guard;
    const { textId } = body as { textId?: string };

    const { data: textData } = await supabase.from('texts').select('content, key_vocabulary').eq('id', textId).single();
    
    if (!textData) {
      return NextResponse.json({ error: "Text not found" }, { status: 404 });
    }

    if (textData.key_vocabulary) {
      return NextResponse.json({ vocab: textData.key_vocabulary });
    }

    // Extract from first 10,000 chars to avoid massive context
    const textSample = textData.content.substring(0, 10000);


    const prompt = `You are an expert English language teacher. Analyze the following literary text and extract 8 to 12 advanced or interesting vocabulary words that a B1-C1 level English learner should know before reading the text.
For each word, provide:
1. "word": the exact word as it appears in the text.
2. "definition": a brief definition in Indonesian.
3. "example": the sentence or phrase from the text where the word is used.

Respond ONLY with valid JSON in this format:
{
  "vocab": [
    { "word": "melancholy", "definition": "perasaan sedih tanpa sebab yang jelas", "example": "A deep melancholy settled over the house." }
  ]
}

Text:
"""
${textSample}
"""`;

    const completion = await runAI("vocab-analysis", {
      messages: [
        { role: "system", content: "You are a helpful JSON-only API. Only output valid JSON." },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 1500,
    }, { userId: user?.id });

    const raw = completion.content || "{}";
    let parsed;
    try {
      const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
      
      if (!parsed.vocab || !Array.isArray(parsed.vocab)) {
         throw new Error("Invalid format");
      }
    } catch {
      return NextResponse.json({ error: "Failed to parse AI response" }, { status: 500 });
    }

    // Cache to DB
    // Fase 19.1: UPDATE tabel texts hanya untuk admin di RLS, jadi cache ditulis dengan service client
    // (pengguna sudah terautentikasi dan sudah berhak membaca teksnya di atas).
    const service = getServiceClient();
    if (service) await service.from('texts').update({ key_vocabulary: parsed.vocab }).eq('id', textId);

    return NextResponse.json({ vocab: parsed.vocab });
  } catch (caught) {
      const error = caught instanceof Error ? caught : new Error(typeof caught === "object" && caught !== null && "message" in caught ? String(caught.message) : "Terjadi kesalahan.");
    console.error("Vocab Extraction Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
