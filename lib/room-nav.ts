// Data ruang untuk navigasi, dipakai bersama oleh Sidebar desktop dan halaman /menu (HP) supaya jumlah alat selalu sama
// (docs/v6/20, R1/R3). Murni (tanpa React/ikon), jadi bisa diuji unit.
import { ROOMS, isPathVisible, resolveItem, type Room, type ResolvedItem } from "./rooms.ts";

export const SIDEBAR_ROOMS_KEY = "lll.sidebar.rooms";

type MenuItem = { name: string; path: string; description: string };

export interface RoomNav {
  slug: Room["slug"];
  eyebrow: string;
  title: string;
  /** Judul seperti di /menu HP: "Ruang I · Belajar Bahasa Inggris". */
  groupTitle: string;
  /** Seksi (judul kecil + tautan) yang tampak menurut flag, urutan ruang. */
  sections: { title: string; items: ResolvedItem[] }[];
  /** Semua item unik (urutan ruang), sama dengan yang dihitung /menu. */
  items: ResolvedItem[];
  count: number;
}

/** Ruang belajar (tanpa Komunitas) untuk navigasi. */
export function learningRoomNav(menu: MenuItem[], courseVisible: boolean, studyVisible = false): RoomNav[] {
  return ROOMS.filter((r) => r.slug !== "komunitas").map((room) => {
    const seen = new Set<string>();
    const sections = room.sections
      .map((s) => ({
        title: s.title,
        items: s.paths
          .filter((p) => isPathVisible(p, courseVisible, studyVisible))
          .map((p) => resolveItem(p, menu))
          .filter((i) => (seen.has(i.path) ? false : (seen.add(i.path), true))),
      }))
      .filter((s) => s.items.length > 0);
    const items = sections.flatMap((s) => s.items);
    return {
      slug: room.slug,
      eyebrow: room.eyebrow,
      title: room.title,
      groupTitle: `${room.eyebrow === room.title ? "" : room.eyebrow + " · "}${room.title}`,
      sections,
      items,
      count: items.length,
    };
  });
}

/** Item "Lainnya" (di luar ruang belajar): isi ruang Komunitas. */
export function moreItems(menu: MenuItem[], courseVisible: boolean, studyVisible = false): ResolvedItem[] {
  const room = ROOMS.find((r) => r.slug === "komunitas");
  return Array.from(new Set((room?.sections ?? []).flatMap((s) => s.paths)))
    .filter((p) => isPathVisible(p, courseVisible, studyVisible))
    .map((p) => resolveItem(p, menu));
}

export type RoomOpenState = Record<string, boolean>;

export function parseRoomOpenState(raw: string | null | undefined): RoomOpenState {
  try {
    const v = JSON.parse(raw || "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === "boolean")) as RoomOpenState;
  } catch {
    return {};
  }
}

/** Ruang yang memuat halaman aktif selalu terbuka (R2); selain itu mengikuti pilihan tersimpan, bawaan tertutup. */
export function roomIsOpen(room: RoomNav, pathname: string, saved: RoomOpenState): boolean {
  if (roomHoldsPath(room, pathname)) return true;
  return saved[room.slug] ?? false;
}

export function roomHoldsPath(room: Pick<RoomNav, "slug" | "items">, pathname: string): boolean {
  if (pathname === `/ruang/${room.slug}`) return true;
  // Beranda (/dashboard) punya tempat sendiri di navigasi utama; ia tercantum di Koleksi, tetapi tidak boleh membuka Koleksi di tiap kunjungan.
  return room.items.some((i) => i.path !== "/dashboard" && (pathname === i.path || pathname.startsWith(i.path + "/")));
}
