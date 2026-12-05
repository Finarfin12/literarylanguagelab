// Level berikutnya jika semua syarat naik level terpenuhi dan tes boleh diambil (migrasi 0008); selain itu null.
// Hanya untuk server. Dipindah dari halaman Beranda agar Peta Belajar memakai logika yang sama.
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadLevelContext } from "@/lib/skill-evidence";
import { canTakeLevelTest, levelUpReadiness } from "@/lib/levels";

export async function loadLevelUpTarget(supabase: SupabaseClient, userId: string | undefined): Promise<string | null> {
  if (!userId) return null;
  try {
    const ctx = await loadLevelContext(supabase, userId);
    if (!ctx.schemaReady || !ctx.level) return null;
    const readiness = levelUpReadiness(ctx.evidence, ctx.level, ctx.vocab, ctx.rules);
    const cooldown = canTakeLevelTest(ctx.lastTestAt, new Date(), ctx.rules.test.cooldownDays);
    return readiness.ready && cooldown.allowed ? readiness.target : null;
  } catch {
    return null;
  }
}
