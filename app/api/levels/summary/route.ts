import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { loadLevelContext, syncSkillLevels } from "@/lib/skill-evidence";
import { SKILLS, SKILL_LABELS, canTakeLevelTest, levelTestAccess, levelUpReadiness, type Skill } from "@/lib/levels";
import { evidenceLabel } from "@/lib/evidence-labels";

/** Ringkasan level per keterampilan, syarat naik level, dan status Tes Naik Level untuk profil. */
export async function GET() {
  try {
    const authResult = await requireUser();
    if (authResult instanceof NextResponse) return authResult;
    const { supabase, user } = authResult;

    const ctx = await loadLevelContext(supabase, user.id);
    if (!ctx.level) return NextResponse.json({ schemaReady: ctx.schemaReady, level: null });

    const levels = (await syncSkillLevels(supabase, user.id, ctx)) ?? null;
    const readiness = levelUpReadiness(ctx.evidence, ctx.level, ctx.vocab, ctx.rules);
    const cooldown = canTakeLevelTest(ctx.lastTestAt, new Date(), ctx.rules.test.cooldownDays);

    const skills = SKILLS.map((skill: Skill) => {
      // Evidence sudah terurut terbaru dulu dari query
      const last = ctx.evidence.find((e) => e.skill === skill);
      return {
        skill,
        label: SKILL_LABELS[skill],
        level: levels?.[skill] ?? ctx.level,
        lastSource: last ? evidenceLabel(last.source, skill) : null,
        lastAt: last?.created_at ?? null,
      };
    });

    const access = levelTestAccess(readiness, cooldown);
    return NextResponse.json({
      schemaReady: ctx.schemaReady,
      level: ctx.level,
      skills,
      readiness,
      test: {
        allowed: cooldown.allowed,
        daysLeft: cooldown.daysLeft,
        nextAt: cooldown.nextAt?.toISOString() ?? null,
        // Tes selalu bisa diambil; kesiapan hanya informasi, penghalangnya hanya masa jeda (spek 15, R4)
        canStart: ctx.schemaReady && access.canStart,
        ready: access.ready,
        nextText: access.nextText,
      },
    });
  } catch (error) {
    console.error("Level summary error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
