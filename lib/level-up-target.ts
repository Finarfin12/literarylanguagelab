// Level berikutnya jika semua syarat naik level terpenuhi dan tes boleh diambil (migrasi 0008); selain itu null.
// Hanya untuk server. Dipindah dari halaman Beranda agar Peta Belajar memakai logika yang sama.
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadLevelContext } from "@/lib/skill-evidence";
import { canTakeLevelTest, levelTestAccess, levelUpReadiness, type LevelTestAccess } from "@/lib/levels";

/**
 * Saran di Beranda dan Peta: level target HANYA bila semua tanda kesiapan lengkap dan tidak sedang masa jeda, supaya Beranda
 * tidak mendesak. Ini bukan penghalang: akses tes ke /english-lab/level-test memakai loadLevelTestAccess (hanya masa jeda).
 */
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

/** Akses Tes Naik Level (spek 15, R4): selalu bisa diambil; satu-satunya penghalang adalah masa jeda antar-tes. */
export async function loadLevelTestAccess(supabase: SupabaseClient, userId: string | undefined): Promise<LevelTestAccess | null> {
  if (!userId) return null;
  try {
    const ctx = await loadLevelContext(supabase, userId);
    if (!ctx.schemaReady || !ctx.level) return null;
    const readiness = levelUpReadiness(ctx.evidence, ctx.level, ctx.vocab, ctx.rules);
    return levelTestAccess(readiness, canTakeLevelTest(ctx.lastTestAt, new Date(), ctx.rules.test.cooldownDays));
  } catch {
    return null;
  }
}
