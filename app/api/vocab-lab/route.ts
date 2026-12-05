import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { computeReviewUpdate, nextReviewDate } from "@/lib/srs-review";
import { SESSION_SIZE, coreLevelFor, guessMeaningLang, selectWords, type LabSource, type LabWord, type PoolWord } from "@/lib/vocab-lab";

// Vocab Lab (spek 12, T8). GET mengambil kata sesi (tersimpan atau Kosakata Inti) beserta kumpulan pengecoh; POST memperbarui
// jadwal ulang kata tersimpan lewat algoritma yang sama dengan Review (lib/srs-review.ts). Tanpa AI. Hanya data pengguna sendiri.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_RESULTS = 30;
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

type SavedRow = {
  id: string;
  word: string;
  definition: string | null;
  context_sentence: string | null;
  mastery_level: number | null;
  repetition_count: number | null;
  interval: number | null;
  efactor: number | null;
  next_review_at: string | null;
};

type CoreRow = {
  word: string;
  cefr_estimate: string | null;
  pos: string | null;
  example: string | null;
  translation_id?: string | null;
  definition_en?: string | null;
};

const missingColumn = (e: { code?: string } | null | undefined) => e?.code === "42703" || e?.code === "PGRST204";

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  const url = new URL(req.url);
  const source: LabSource = url.searchParams.get("source") === "inti" ? "inti" : "tersimpan";
  const size = Math.max(3, Math.min(SESSION_SIZE, Number(url.searchParams.get("size")) || SESSION_SIZE));
  const seed = Number(url.searchParams.get("seed")) || Math.floor(Math.random() * 1_000_000);

  const { data: profile } = await supabase.from("profiles").select("cefr_level").eq("id", user.id).maybeSingle();
  const level = coreLevelFor(profile?.cefr_level as string | null | undefined);
  const idx = LEVELS.indexOf(level);
  const levels = LEVELS.filter((_, i) => Math.abs(i - idx) <= 1);

  const [savedRes, coreRes] = await Promise.all([
    supabase
      .from("vocabulary")
      .select("id, word, definition, context_sentence, mastery_level, repetition_count, interval, efactor, next_review_at")
      .eq("user_id", user.id)
      .order("next_review_at", { ascending: true })
      .limit(300),
    (async () => {
      // translation_id (arti Indonesia, migrasi 0022) diutamakan; tanpa kolomnya, pakai definition_en.
      const withId = await supabase
        .from("core_words")
        .select("word, cefr_estimate, pos, example, translation_id, definition_en")
        .in("cefr_estimate", levels)
        .limit(700);
      if (!withId.error) return withId;
      if (!missingColumn(withId.error)) return withId;
      return supabase.from("core_words").select("word, cefr_estimate, pos, example, definition_en").in("cefr_estimate", levels).limit(700);
    })(),
  ]);

  const nowIso = new Date().toISOString();
  const saved: LabWord[] = ((savedRes.data ?? []) as SavedRow[])
    .filter((r) => r.word && r.definition && r.definition.trim() && !r.definition.startsWith("Collocation for:"))
    .map((r) => ({
      key: `v:${r.id}`,
      vocabId: r.id,
      word: r.word.trim(),
      meaning: (r.definition as string).trim(),
      lang: guessMeaningLang(r.definition as string),
      example: r.context_sentence?.trim() || null,
      pos: null,
      level: null,
      source: "tersimpan" as const,
      mastery: r.mastery_level ?? 0,
      repetition: r.repetition_count ?? 0,
      interval: r.interval ?? 0,
      efactor: Number(r.efactor ?? 2.5),
      dueAt: r.next_review_at ?? nowIso,
    }));

  const coreRows = (coreRes.data ?? []) as CoreRow[];
  const core: LabWord[] = [];
  for (const r of coreRows) {
    const id = r.translation_id?.trim();
    const en = r.definition_en?.trim();
    const meaning = id || en;
    if (!r.word || !meaning) continue;
    core.push({
      key: `c:${r.word.toLowerCase()}`,
      vocabId: null,
      word: r.word.trim(),
      meaning,
      lang: id ? "id" : "en",
      example: r.example?.trim() || null,
      pos: r.pos ?? null,
      level: r.cefr_estimate ?? null,
      source: "inti",
      mastery: 0,
      repetition: 0,
      interval: 0,
      efactor: 2.5,
      dueAt: null,
    });
  }

  const selection = selectWords({ source, saved, core, profileLevel: level, size, seed });
  const pool: PoolWord[] = [...core, ...saved].map((w) => ({ word: w.word, meaning: w.meaning, lang: w.lang, pos: w.pos, level: w.level }));
  const due = saved.filter((w) => w.dueAt && w.dueAt <= nowIso).length;

  return NextResponse.json({ words: selection.words, pool, filledFromCore: selection.filledFromCore, source: selection.source, level, savedCount: saved.length, dueCount: due, seed });
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Badan permintaan tidak valid." }, { status: 400 });
  }
  const raw = (body as { results?: unknown }).results;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_RESULTS) {
    return NextResponse.json({ error: `Kirim 1 sampai ${MAX_RESULTS} hasil.` }, { status: 400 });
  }
  const results: { vocabId: string; quality: number }[] = [];
  for (const r of raw) {
    const vocabId = (r as { vocabId?: unknown }).vocabId;
    const quality = Number((r as { quality?: unknown }).quality);
    if (typeof vocabId !== "string" || !UUID.test(vocabId) || !Number.isInteger(quality) || quality < 0 || quality > 5) {
      return NextResponse.json({ error: "Hasil tidak valid." }, { status: 400 });
    }
    results.push({ vocabId, quality });
  }

  let updated = 0;
  for (const r of results) {
    const { data: row } = await supabase
      .from("vocabulary")
      .select("interval, repetition_count, efactor, error_modifier, consecutive_correct")
      .eq("id", r.vocabId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!row) continue;
    const update = computeReviewUpdate(r.quality, {
      lastInterval: row.interval,
      lastRepetition: row.repetition_count,
      lastEaseFactor: row.efactor,
      errorModifier: row.error_modifier,
      consecutiveCorrect: row.consecutive_correct,
    });
    const { error } = await supabase
      .from("vocabulary")
      .update({
        mastery_level: update.mastery_level,
        next_review_at: nextReviewDate(new Date(), update.nextInDays).toISOString(),
        interval: update.interval,
        repetition_count: update.repetition_count,
        efactor: update.efactor,
        error_modifier: update.error_modifier,
        consecutive_correct: update.consecutive_correct,
      })
      .eq("id", r.vocabId)
      .eq("user_id", user.id);
    if (!error) updated++;
  }
  if (updated > 0) {
    await supabase.from("activity_logs").insert(Array.from({ length: updated }, () => ({ user_id: user.id, action_type: "reviewed_vocab" })));
  }
  return NextResponse.json({ success: true, updated });
}
