import { runAI } from "@/lib/ai/run";
import { guardAIRoute } from "@/lib/ai/guard";
import { NextResponse } from "next/server";
import { getUserCefr } from "@/lib/user-level";
import { explanationLanguage } from "@/lib/cefr";
import { recordEvidence } from "@/lib/skill-evidence";

const SYSTEM_PROMPT = `You are an expert English grammar tutor for Indonesian learners. The user will give you a piece of English text (could be an email, chat message, essay, or any text). Your job is to:

1. Identify ALL grammar, spelling, punctuation, and word-choice mistakes.
2. For each mistake, explain WHY it is wrong in simple Indonesian (Bahasa Indonesia).
3. Provide the corrected version.
4. Give an overall grammar score from 0-100.

IMPORTANT: You MUST respond with ONLY valid JSON. No markdown, no code fences, JUST the raw JSON object.

Response format:
{
  "score": 78,
  "corrections": [
    {
      "original": "the wrong phrase",
      "corrected": "the corrected phrase",
      "category": "Tense|Subject-Verb Agreement|Article|Preposition|Spelling|Punctuation|Word Choice|Plural/Singular|Run-on Sentence|Fragment",
      "explanation_id": "Penjelasan dalam bahasa Indonesia yang sederhana dan ramah, mengapa ini salah.",
      "explanation_en": "Brief English explanation."
    }
  ],
  "corrected_text": "The full corrected version of the text.",
  "tips": ["Satu atau dua tips umum dalam bahasa Indonesia untuk meningkatkan grammar pengguna."]
}

If the text has no errors, return score 100 with empty corrections array. Always be encouraging and supportive.`;

export async function POST(req: Request) {
  try {
    const guard = await guardAIRoute(req, { limitKey: "grammar-clinic", maxChars: 20000, maxMessages: 5 });
    if (guard instanceof NextResponse) return guard;
    const { user, supabase, body } = guard;
    const { text } = body as { text?: string };

    if (!text || !text.trim()) {
      return NextResponse.json({ error: "Teks tidak boleh kosong." }, { status: 400 });
    }


    // Penyesuaian bahasa penjelasan menurut level pengguna (dari profiles di server)
    const lang = explanationLanguage(await getUserCefr(supabase, user.id));
    let levelNote = "";
    if (lang === "id") levelNote = "\n\nThe learner is a beginner (A1-A2): keep explanation_id very simple with short sentences and no grammar jargon; keep explanation_en to one short line.";
    else if (lang === "en") levelNote = "\n\nThe learner is upper-intermediate or above (B2+): make explanation_en the main, more precise explanation; keep explanation_id to one short line.";

    const completion = await runAI("grammar-clinic", {
      messages: [
        { role: "system", content: SYSTEM_PROMPT + levelNote },
        { role: "user", content: text }
      ],
      temperature: 0.2,
      max_tokens: 2000,
    }, { userId: user?.id });

    const raw = completion.content || "{}";

    // Try to parse JSON — handle cases where AI wraps in ```json
    let parsed;
    try {
      const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      // Fallback if AI doesn't return valid JSON
      parsed = {
        score: 0,
        corrections: [],
        corrected_text: text,
        tips: ["Maaf, AI gagal menganalisis teks ini. Silakan coba lagi."],
        raw_response: raw
      };
    }

    // Bukti keterampilan grammar (best effort). Skor 0 dari fallback gagal-parse tidak dicatat.
    if (typeof parsed.score === "number" && parsed.score > 0) {
      await recordEvidence(supabase, user.id, { skill: "grammar", source: "grammar_clinic", score: parsed.score });
    }

    // Save session to Supabase
    try {
      if (user && parsed.corrections) {
        // Extract unique categories
        const categories = Array.from(new Set(parsed.corrections.map((c: {category?:string}) => c.category).filter(Boolean)));
        
        await supabase.from("grammar_sessions").insert({
          user_id: user.id,
          original_text: text,
          corrected_text: parsed.corrected_text || text,
          score: parsed.score || 0,
          corrections: parsed.corrections,
          error_categories: categories
        });

        // Phase 12: Personalized Error-Based Vocabulary Priority
        if (parsed.corrections && parsed.corrections.length > 0) {
          const originalWords = parsed.corrections.map((c: {original?:string}) => (c.original || "").toLowerCase().split(/\W+/)).flat().filter(Boolean);
          const { data: userVocab } = await supabase.from('vocabulary').select('id, word').eq('user_id', user.id);
          
          if (userVocab && userVocab.length > 0) {
            const errorVocabIds = userVocab
              .filter(v => originalWords.includes(v.word.toLowerCase()))
              .map(v => v.id);
            
            if (errorVocabIds.length > 0) {
              await supabase.from('vocabulary')
                .update({ error_modifier: 0.7, consecutive_correct: 0 })
                .in('id', errorVocabIds);
            }
          }
        }
      }
    } catch (dbError) {
      console.error("Failed to save grammar session:", dbError);
    }

    return NextResponse.json(parsed);
  } catch (caught) {
      const error = caught instanceof Error ? caught : new Error(typeof caught === "object" && caught !== null && "message" in caught ? String(caught.message) : "Terjadi kesalahan.");
    console.error("Grammar Clinic Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
