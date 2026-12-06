import { POST as simplifyPOST } from "../simplify-text/route";
import { runAI } from "@/lib/ai/run";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { isFeatureOn } from "@/lib/ai/flags";
import { validateBody } from "@/lib/ai/guard-rules";
import { formatAITextResponse, withAITextOutputRules } from "@/lib/ai-output";
import { getUserCefr } from "@/lib/user-level";
import { LENS_PROMPTS, LANGUAGE_EXEMPT_MODES, PROMPT_VERSION, RAW_OUTPUT_MODES } from "@/lib/lens-prompts";
import { resolveLensId } from "@/lib/lenses";
import { lensLanguageKey, lensLanguageRule, normalizeLanguagePref } from "@/lib/lens-language";
import { lensCacheKey } from "@/lib/lens-cache";
import { getCachedLens, putCachedLens } from "@/lib/lens-cache-server";
import { splitBrief } from "@/lib/lens-safe";
import { datamuseGet, datamuseGetAll } from "@/lib/datamuse-server";
import { lexiconPaths, mapIpa, mapSynonymCandidates, sanitizeLexiconWord, isSingleWord } from "@/lib/datamuse";

export async function POST(req: Request) {
  try {
    // Jalur lama Simplify memakai validasi, cache, dan kuota yang sama (Teks sesuai level).
    const raw = await req.clone().json().catch(() => null);
    if (raw?.mode === "simplify") {
      const response = await simplifyPOST(new Request(req.url, {
        method: "POST", headers: req.headers,
        body: JSON.stringify({ text: raw.word, level: raw.level }),
      }));
      if (!response.ok) return response;
      const result = await response.json();
      return NextResponse.json({ ...result, result: result.simplifiedText });
    }
    const auth = await requireUser();
    if (auth instanceof NextResponse) return auth;
    const { user, supabase } = auth;

    const checked = validateBody(await req.json().catch(() => null), { maxChars: 10000, maxMessages: 5 });
    if (!checked.ok) {
      // Permintaan sampah tetap dihitung ke batas pemakaian (sama seperti guardAIRoute).
      const limited = await checkRateLimit(user.id, "lookup");
      return limited ?? NextResponse.json({ error: checked.error }, { status: checked.status });
    }
    const { word, contextSentence: rawContext, title, author, mode: rawMode = "literary-focus", dictionaryPrefs, quotes: rawQuotes } = checked.body as {
      quotes?: unknown; word?: string; contextSentence?: string; title?: string; author?: string; mode?: string;
      dictionaryPrefs?: { def_language?: string; show_register?: boolean; show_etymology?: boolean };
    };
    // Id lama (dictionary, synonyms, quote, lyricism, ...) tetap diterima lewat alias.
    const mode = resolveLensId(typeof rawMode === "string" ? rawMode : "literary-focus");

    if (typeof word !== "string" || !word.trim() || word.length > 300 || !LENS_PROMPTS[mode]) {
      return NextResponse.json({ error: "Invalid request parameters" }, { status: 400 });
    }

    // Bandingkan pemakaian: hanya dari kutipan buku yang dikirim klien (maks 5 kalimat), tidak ada kutipan dari luar.
    const quotes = Array.isArray(rawQuotes) ? rawQuotes.filter((q): q is string => typeof q === "string" && q.trim().length > 0).slice(0, 5).map((q) => q.slice(0, 500)) : [];
    if (mode === "compare-usage" && quotes.length < 2) return NextResponse.json({ error: "Invalid request parameters" }, { status: 400 });
    const contextSentence = mode === "compare-usage" ? quotes.join(" | ") : rawContext;

    const level = await getUserCefr(supabase, user.id);
    const pref = normalizeLanguagePref(dictionaryPrefs?.def_language);
    const languageKey = lensLanguageKey(level, pref, mode);
    const cacheKey = lensCacheKey({ word, context: contextSentence, lens: mode, languageKey, promptVersion: PROMPT_VERSION });

    // Cache hit dijawab sebelum batas pemakaian (tidak memanggil AI), tetapi fitur yang dimatikan admin tetap mati.
    if (await isFeatureOn("lookup")) {
      const hit = await getCachedLens(cacheKey);
      if (hit) {
        return NextResponse.json({ result: hit.result, brief: hit.brief, mode, source: hit.source, cached: true });
      }
    }

    const limited = await checkRateLimit(user.id, "lookup");
    if (limited) return limited;

    let prompt = `Target Word/Phrase: "${word}"\nContext Sentence: "${contextSentence || "No context provided"}"`;
    if (mode === "compare-usage") {
      prompt = `Target Word/Phrase: "${word}"\nQuoted sentences:\n${quotes.map((q, i) => `${i + 1}. ${q}`).join("\n")}`;
    } else if (title && author) {
      prompt += `\nFrom: ${title} by ${author}`;
    }

    // Lensa berbasis data: IPA dan kandidat sinonim dari Datamuse (gagal → AI memberi label perkiraan).
    const clean = sanitizeLexiconWord(word);
    let ipa: string | null = null;
    let source: "ai" | "datamuse+ai" = "ai";
    if (mode === "phonetics") {
      if (clean && isSingleWord(clean)) ipa = mapIpa(await datamuseGet(lexiconPaths("pronunciation", clean)[0]), clean);
      prompt += ipa ? `\nIPA from dictionary data: /${ipa}/` : "\nIPA from dictionary data: MISSING";
      if (ipa) source = "datamuse+ai";
    } else if (mode === "nuance" && clean) {
      const [syn, ml] = await datamuseGetAll(lexiconPaths("synonyms", clean));
      const candidates = mapSynonymCandidates(syn, ml, clean);
      if (candidates.length) {
        prompt += `\nCandidate synonyms (from Datamuse): ${candidates.join(", ")}`;
        source = "datamuse+ai";
      }
    }

    const shouldFormatText = !RAW_OUTPUT_MODES.has(mode);
    let systemContent = shouldFormatText ? withAITextOutputRules(LENS_PROMPTS[mode]) : LENS_PROMPTS[mode];
    if (mode === "literary-focus" && dictionaryPrefs) {
      let rules = "\n\nPREFERENCES:";
      if (dictionaryPrefs.show_register) rules += "\n- Explicitly mention the register (archaic, formal, slang, ...).";
      if (dictionaryPrefs.show_etymology) rules += "\n- Include a brief etymology of the word.";
      if (rules !== "\n\nPREFERENCES:") systemContent += rules;
    }
    // Satu aturan bahasa: lib/lens-language.ts (level pengguna dari server → preferensi eksplisit).
    if (shouldFormatText && (!LANGUAGE_EXEMPT_MODES.has(mode) || mode === "translate" || mode === "sentence-translation")) {
      systemContent += `\n\nLANGUAGE: ${lensLanguageRule(level, pref, mode)}`;
    }

    const completion = await runAI("lookup", {
      messages: [
        { role: "system", content: systemContent },
        { role: "user", content: prompt },
      ],
    }, { userId: user.id });

    const rawResult = completion.content || "";
    let result = shouldFormatText ? formatAITextResponse(rawResult) : rawResult;
    let brief: string | null = null;
    if (mode === "literary-focus") {
      const split = splitBrief(result);
      brief = split.brief;
      result = split.body;
    }

    await putCachedLens(cacheKey, mode, PROMPT_VERSION, { result, brief, source });

    try {
      await supabase.from("activity_logs").insert({ user_id: user.id, action_type: `Word Lookup: ${mode}` });
    } catch (logError) {
      console.error("Failed to log activity:", logError);
    }

    return NextResponse.json({ result, brief, mode, source, ipa, cached: false });
  } catch (error: unknown) {
    console.error("Lookup Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
