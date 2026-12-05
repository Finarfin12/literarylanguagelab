import { runAI } from "@/lib/ai/run";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/utils/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { extractJsonObject } from "@/lib/ai/json";
import { cleanWordParam, selectWordOfTheDay, validateWotd, type WotdBrief } from "@/lib/wotd";

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Satu sumber kata hari ini untuk kartu dan panel (spek A3): kata baru sesuai level → tersimpan paling lemah → cadangan. */
async function loadBrief(supabase: Supa, userId: string): Promise<WotdBrief> {
  const today = new Date().toISOString().slice(0, 10);
  const [profile, vocab] = await Promise.all([
    supabase.from("profiles").select("cefr_level").eq("id", userId).maybeSingle(),
    supabase.from("vocabulary").select("word, mastery_level, definition, context_sentence").eq("user_id", userId).limit(1000),
  ]);
  const level = (profile.data?.cefr_level as string | null | undefined) ?? null;
  const L = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const cur = Math.max(0, L.indexOf((level ?? "").toUpperCase()));
  const levels = L.filter((_, i) => Math.abs(i - cur) <= 1);
  // translation_id (arti Indonesia, migrasi 0022) diutamakan; tanpa kolomnya pakai definition_en
  let coreRes = await supabase.from("core_words").select("word, cefr_estimate, example, translation_id, definition_en").in("cefr_estimate", levels).limit(900);
  if (coreRes.error) coreRes = (await supabase.from("core_words").select("word, cefr_estimate, example, definition_en").in("cefr_estimate", levels).limit(900)) as typeof coreRes;
  return selectWordOfTheDay({
    userId,
    dateKey: today,
    level,
    saved: (vocab.data ?? []).map((v) => ({ word: v.word, mastery: v.mastery_level, meaning: v.definition, context: v.context_sentence })),
    core: (coreRes.data ?? []) as never,
  });
}

// GET ?ringkas=1: kata ringkas untuk kartu (tanpa AI). Tanpa parameter: mini-lesson + kuis 1 soal (AI), hanya saat pengguna menekan
// "Pelajari". ?word= mengajarkan kata yang sama dengan yang tampil di kartu, walau kosakata pengguna berubah sesudahnya.
export async function GET(req: Request) {
  try {
    const authResult = await requireUser();
    if (authResult instanceof NextResponse) return authResult;
    const { user } = authResult;

    const supabase = await createClient();
    const params = new URL(req.url).searchParams;
    const brief = await loadBrief(supabase, user.id);
    if (params.get("ringkas") === "1") {
      return NextResponse.json({ uid: user.id, word: brief.word, meaning_id: brief.meaning, level: brief.level, source: brief.source }, { headers: { "Cache-Control": "private, no-store" } });
    }

    const rateLimitRes = await checkRateLimit(user.id, "wotd");
    if (rateLimitRes) return rateLimitRes;

    const asked = cleanWordParam(params.get("word"));
    const wordToTeach = asked ?? brief.word;
    const context = (asked && asked.toLowerCase() !== brief.word.toLowerCase() ? "" : brief.context ?? brief.meaning) ?? "";

    const prompt = `You are a lively English tutor. The "Word of the Day" for the user is "${wordToTeach}".
Context/Definition: "${context}"

Generate a short, engaging mini-lesson (in Indonesian) and a quick quiz.
Include:
1. Meaning (Arti)
2. Common Collocations (Kata yang sering dipasangkan, max 3)
3. A 1-question multiple choice quiz testing the meaning or usage of the word, with 3 or 4 options.

Respond ONLY with valid JSON, no comments.
Format:
{
  "word": "${wordToTeach}",
  "lesson": "Explanation...",
  "collocations": ["collocation 1", "collocation 2"],
  "quiz": {
    "question": "Quiz question here...",
    "options": ["A", "B", "C", "D"],
    "answer": 0
  }
}
"answer" is the zero-based index of the correct option.`;

    const completion = await runAI("wotd", {
      messages: [
        { role: "system", content: "You are a helpful JSON-only API. Only output valid JSON." },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 1000,
    }, { userId: user.id });

    const lesson = validateWotd(extractJsonObject(completion.content), wordToTeach);
    if (!lesson) {
      return NextResponse.json({ error: "AI mengembalikan pelajaran yang tidak valid. Coba lagi." }, { status: 502 });
    }
    return NextResponse.json(lesson);
  } catch (error: unknown) {
    console.error("WOTD Error:", error);
    return NextResponse.json({ error: "Layanan AI gagal membuat pelajaran. Coba lagi." }, { status: 500 });
  }
}
