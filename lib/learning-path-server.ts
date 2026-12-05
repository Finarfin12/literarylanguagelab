// Memuat data Peta Belajar dari database lalu menyusunnya (lib/learning-path.ts). Hanya untuk server.
// Menghormati flag Kursus Dasar dan Modul Belajar (admin selalu melihat) dan tabel yang belum ada (fallback).
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCourseAccess } from "@/lib/course-access";
import { getStudyAccess } from "@/lib/study-access";
import { loadUnitProgress, loadUnits } from "@/lib/course-server";
import { loadCompletedLessons, loadStudyIndex } from "@/lib/study-server";
import { loadLevelUpTarget } from "@/lib/level-up-target";
import { SUPPORT_LABELS, buildLearningPath, type LearningPath } from "@/lib/learning-path";
import { MENU_GROUPS } from "@/lib/menu-config";
import { resolveItem } from "@/lib/rooms";

const MENU_ITEMS = MENU_GROUPS.flatMap((g) => g.items);

export interface LoadedPath {
  path: LearningPath;
  courseVisible: boolean;
  studyVisible: boolean;
  /** Pratinjau admin: konten masih tersembunyi dari pengguna lain. */
  previewOnly: boolean;
  /** Jumlah unit kursus selesai; undefined bila kursus tidak tampil (Beranda tidak mengubah perilaku pemula baru). */
  completedUnits: number | undefined;
}

export async function loadLearningPath(
  supabase: SupabaseClient,
  userId: string | undefined,
  opts: { cefr: string | null; levelUpTarget?: string | null }
): Promise<LoadedPath> {
  const [course, study] = userId
    ? await Promise.all([getCourseAccess(supabase, userId), getStudyAccess(supabase, userId)])
    : [{ visible: false, isAdmin: false, flagOn: false }, { visible: false, isAdmin: false, flagOn: false }];

  const [units, unitProgress, index, completedLessons, levelUpTarget] = await Promise.all([
    course.visible ? loadUnits(supabase) : Promise.resolve({ available: false, units: [] }),
    course.visible && userId ? loadUnitProgress(supabase, userId) : Promise.resolve([]),
    study.visible ? loadStudyIndex(supabase) : Promise.resolve({ available: false, subjects: [], lessons: [] }),
    study.visible && userId ? loadCompletedLessons(supabase, userId) : Promise.resolve(new Set<string>()),
    opts.levelUpTarget !== undefined ? Promise.resolve(opts.levelUpTarget) : loadLevelUpTarget(supabase, userId),
  ]);

  const courseVisible = course.visible && units.available;
  const studyVisible = study.visible && index.available;
  const path = buildLearningPath({
    units: units.units,
    unitProgress,
    subjects: index.subjects,
    lessons: index.lessons,
    completedLessons,
    cefr: opts.cefr,
    levelUpTarget,
    courseVisible,
    studyVisible,
    labelOf: (p) => {
      const r = resolveItem(p, MENU_ITEMS);
      return r.name === p ? SUPPORT_LABELS[p] ?? p : r.name;
    },
  });

  const completedUnits = courseVisible ? path.levels.reduce((n, l) => n + l.items.filter((i) => i.state === "done").length, 0) : undefined;
  const previewOnly = (course.isAdmin && !course.flagOn) || (study.isAdmin && !study.flagOn);
  return { path, courseVisible, studyVisible, previewOnly, completedUnits };
}
