import "server-only";
import { getRequestUser } from "@/utils/supabase/get-user";
import { buildReadingShelf } from "@/lib/reading-shelf";
import { pickStarters, type StarterPersonal, type StarterCategory } from "@/lib/kala-starters";

export async function loadKalaStarters({ excludeIds = [], count = 4, categories, includePersonal = true }: { excludeIds?: string[]; count?: number; categories?: StarterCategory[]; includePersonal?: boolean } = {}) {
  const { supabase, user } = await getRequestUser();
  let level: string | null = null;
  const personal: StarterPersonal = {};
  if (user) {
    const [profile, saved, due, reading] = await Promise.all([
      supabase.from("profiles").select("cefr_level").eq("id", user.id).maybeSingle(),
      includePersonal ? supabase.from("vocabulary").select("word").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle() : Promise.resolve({ data: null }),
      includePersonal ? supabase.from("vocabulary").select("word").eq("user_id", user.id).lte("next_review_at", new Date().toISOString()).order("next_review_at", { ascending: true }).limit(1).maybeSingle() : Promise.resolve({ data: null }),
      includePersonal ? supabase.from("reading_sessions").select("text_id, source_key, source_title, progress_pct, last_active_at, texts(title, author)").eq("user_id", user.id).order("last_active_at", { ascending: false }).limit(20) : Promise.resolve({ data: null }),
    ]);
    level = profile.data?.cefr_level ?? null;
    personal.savedWord = saved.data?.word;
    personal.dueWord = due.data?.word;
    const book = buildReadingShelf(reading.data, 1)[0];
    if (book && !book.needsMeta) personal.bookTitle = book.title;
  }
  return { starters: pickStarters({ level, personal, excludeIds, count, categories }), storageKey: `kala-starters:${user?.id ?? "guest"}` };
}
