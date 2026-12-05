import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getCourseAccess } from "@/lib/course-access";
import { getStudyAccess } from "@/lib/study-access";
import { loadUnits } from "@/lib/course-server";
import { isMissingSchema } from "@/lib/skill-evidence";
import { MATERIAL_QUERY_MAX, cleanMaterialQuery, escapeLike, matchUnits, rankHits, snippetAround, type MaterialHit } from "@/lib/material-search";

/**
 * Cari di materi (K18): judul dan isi unit Kursus Dasar dan pelajaran Modul Belajar. Tanpa AI. Hanya untuk pengguna
 * yang masuk; hasil mengikuti flag Kursus/Modul (admin melihat keduanya) dan RLS (pengguna biasa hanya konten terbit).
 */
export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  const raw = new URL(req.url).searchParams.get("q");
  const q = cleanMaterialQuery(raw);
  if (!q) return NextResponse.json({ error: `Tulis 2-${MATERIAL_QUERY_MAX} karakter untuk dicari.` }, { status: 400 });

  const [course, study] = await Promise.all([getCourseAccess(supabase, user.id), getStudyAccess(supabase, user.id)]);
  const hits: MaterialHit[] = [];

  if (course.visible) {
    const { units } = await loadUnits(supabase);
    hits.push(...matchUnits(units, q));
  }

  if (study.visible) {
    const like = `%${escapeLike(q)}%`;
    const [byTitle, byBody] = await Promise.all([
      supabase.from("study_lessons").select("slug, subject_slug, title, body_md").ilike("title", like).limit(8),
      supabase.from("study_lessons").select("slug, subject_slug, title, body_md").ilike("body_md", like).limit(8),
    ]);
    for (const res of [byTitle, byBody]) {
      if (res.error && !isMissingSchema(res.error)) console.error("cari materi gagal:", res.error.message);
    }
    const rows = [...(byTitle.data ?? []), ...(byBody.data ?? [])] as { slug: string; subject_slug: string; title: string; body_md: string }[];
    const seen = new Set<string>();
    const unique = rows.filter((r) => !seen.has(r.slug) && seen.add(r.slug));
    const subjectSlugs = Array.from(new Set(unique.map((r) => r.subject_slug)));
    const subjects = subjectSlugs.length ? await supabase.from("study_subjects").select("slug, title").in("slug", subjectSlugs) : { data: [] };
    const titleOf = new Map(((subjects.data ?? []) as { slug: string; title: string }[]).map((s) => [s.slug, s.title]));
    const fold = q.toLowerCase();
    for (const r of unique) {
      hits.push({
        kind: "lesson",
        title: r.title,
        href: `/modul/${r.subject_slug}/${r.slug}`,
        where: titleOf.get(r.subject_slug) ?? "Modul Belajar",
        snippet: snippetAround(r.body_md, q),
        inTitle: r.title.toLowerCase().includes(fold),
      });
    }
  }

  return NextResponse.json({ q, items: rankHits(hits, 12) });
}
