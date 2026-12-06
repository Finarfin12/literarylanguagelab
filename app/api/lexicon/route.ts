import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { datamuseGetAll } from "@/lib/datamuse-server";
import {
  isLexiconKind,
  isSingleWord,
  lexiconPaths,
  mapCollocations,
  mapIpa,
  mapRhymes,
  mapSemantic,
  mapSynonymCandidates,
  sanitizeLexiconWord,
} from "@/lib/datamuse";

// Data kamus untuk lensa (docs/v6/26 butir 4): lewat server, tanpa AI. Gagal → 502 supaya klien memakai AI berlabel "perkiraan AI".
export const maxDuration = 15;

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;

  const params = new URL(req.url).searchParams;
  const kind = params.get("kind");
  const word = sanitizeLexiconWord(params.get("word"));
  if (!isLexiconKind(kind) || !word) return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });

  // Pelafalan dan rima hanya bermakna untuk kata tunggal.
  if ((kind === "pronunciation" || kind === "rhyme") && !isSingleWord(word)) {
    return NextResponse.json({ kind, source: "datamuse", unsupported: "phrase", data: null });
  }

  const results = await datamuseGetAll(lexiconPaths(kind, word));
  if (results.every((r) => r === null)) {
    return NextResponse.json({ error: "Layanan kamus tidak merespons." }, { status: 502 });
  }

  let data: unknown;
  if (kind === "pronunciation") data = { ipa: mapIpa(results[0], word) };
  else if (kind === "rhyme") data = mapRhymes(results[0], results[1], word);
  else if (kind === "collocations") data = mapCollocations(results[0], results[1]);
  else if (kind === "semantic") data = mapSemantic(word, results[0], results[1], results[2], results[3]);
  else data = { candidates: mapSynonymCandidates(results[0], results[1], word) };

  return NextResponse.json({ kind, source: "datamuse", data }, { headers: { "Cache-Control": "private, max-age=3600" } });
}
