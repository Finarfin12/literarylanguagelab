// Navigasi utama v6 (K1): Beranda · Belajar · Baca · Kata · Menu. Fungsi murni, tanpa React, supaya bisa diuji unit
// (tests/primary-nav.test.mts) dan dipakai bersama oleh bilah bawah HP dan Sidebar desktop.

export type NavKey = "beranda" | "belajar" | "baca" | "kata" | "menu";
export type NavIcon = "home" | "map" | "book-open" | "book-marked" | "menu";

export interface PrimaryNavItem {
  key: NavKey;
  label: string;
  href: string;
  icon: NavIcon;
  /** Awalan path yang menyalakan item ini (cocok per segmen: "/read" cocok dengan "/read/x", bukan "/reader"). */
  match: string[];
  /** Penanda sorotan tutorial (data-tour). */
  tour?: string;
}

export const PRIMARY_NAV: PrimaryNavItem[] = [
  { key: "beranda", label: "Beranda", href: "/dashboard", icon: "home", match: ["/dashboard"], tour: "nav-beranda" },
  {
    key: "belajar",
    label: "Belajar",
    href: "/belajar",
    icon: "map",
    match: [
      "/belajar",
      "/kursus",
      "/modul",
      "/english-lab/placement-test",
      "/english-lab/level-test",
      "/frasa-harian",
      "/kesalahan-umum",
      "/pasangan-bunyi",
      "/latihan-membaca",
      "/ruang/belajar-dasar",
    ],
    tour: "nav-belajar",
  },
  { key: "baca", label: "Baca", href: "/baca", icon: "book-open", match: ["/baca", "/gutenberg", "/read", "/preview"], tour: "nav-baca" },
  {
    key: "kata",
    label: "Kata",
    href: "/kata",
    icon: "book-marked",
    match: [
      "/kata",
      "/vocabulary",
      "/review",
      "/idioms",
      "/glossary",
      "/library",
      "/tools/a-z-dictionary",
      "/tools/lexicon-search",
      "/english-lab/grammar",
      "/english-lab/grammar-clinic",
      "/english-lab/flashcard",
    ],
    tour: "nav-kata",
  },
  { key: "menu", label: "Menu", href: "/menu", icon: "menu", match: ["/menu"], tour: "nav-menu" },
];

/** Empat tujuan belajar (tanpa Menu): dipakai Sidebar desktop. */
export const PRIMARY_DESTINATIONS = PRIMARY_NAV.filter((i) => i.key !== "menu");

/** Cocok per segmen path, bukan sekadar awalan teks. */
export function pathMatches(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

/** Item mana yang menyala untuk sebuah path. Halaman di luar empat tujuan (alat, profil, pengaturan, dll.) menyalakan Menu. */
export function activeNavKey(pathname: string): NavKey {
  const path = pathname.split("?")[0].split("#")[0] || "/";
  for (const item of PRIMARY_DESTINATIONS) {
    if (item.match.some((p) => pathMatches(path, p))) return item.key;
  }
  return "menu";
}
