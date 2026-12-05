import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { computeReviewUpdate, nextReviewDate } from "@/lib/srs-review";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { vocabId, quality, lastInterval, lastRepetition, lastEaseFactor } = await req.json();

    if (!vocabId || quality === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Fetch current vocabulary details for Phase 12
    const { data: vocab } = await supabase.from('vocabulary').select('error_modifier, consecutive_correct').eq('id', vocabId).single();
    // Satu algoritma SRS untuk Review dan Vocab Lab: lib/srs-review.ts (SM-2 + pengubah kesalahan)
    const update = computeReviewUpdate(Number(quality), {
      lastInterval,
      lastRepetition,
      lastEaseFactor,
      errorModifier: vocab?.error_modifier,
      consecutiveCorrect: vocab?.consecutive_correct,
    });
    const nextReview = nextReviewDate(new Date(), update.nextInDays);

    // Update vocabulary in DB
    const { error } = await supabase
      .from("vocabulary")
      .update({
        mastery_level: update.mastery_level, // pakai jumlah pengulangan untuk tampilan penguasaan
        next_review_at: nextReview.toISOString(),
        interval: update.interval,
        repetition_count: update.repetition_count,
        efactor: update.efactor,
        error_modifier: update.error_modifier,
        consecutive_correct: update.consecutive_correct
      })
      .eq("id", vocabId)
      .eq("user_id", user.id);

    if (error) throw error;

    // Log Activity for review
    await supabase.from("activity_logs").insert({
      user_id: user.id,
      action_type: "reviewed_vocab",
    });

    return NextResponse.json({ success: true, nextReview });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
