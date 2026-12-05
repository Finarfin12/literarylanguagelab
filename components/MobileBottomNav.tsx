"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookMarked, BookOpen, LayoutDashboard, Map, Menu, type LucideIcon } from "lucide-react";
import { PRIMARY_NAV, activeNavKey, type NavIcon } from "@/lib/primary-nav";

// Bilah bawah v6 (K1): Beranda · Belajar · Baca · Kata · Menu. Daftar dan aturan nyalanya ada di lib/primary-nav.ts
// (diuji unit). Halaman di luar empat tujuan (alat, profil, pengaturan, dll.) menyalakan Menu.
const ICONS: Record<NavIcon, LucideIcon> = {
  home: LayoutDashboard,
  map: Map,
  "book-open": BookOpen,
  "book-marked": BookMarked,
  menu: Menu,
};

export default function MobileBottomNav() {
  const pathname = usePathname();
  const active = activeNavKey(pathname);

  return (
    <nav
      aria-label="Navigasi utama"
      className="lg:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border z-50 px-1 pt-1 flex justify-around items-center safe-area-pb"
    >
      {PRIMARY_NAV.map((item) => {
        const isActive = item.key === active;
        const Icon = ICONS[item.icon];
        return (
          <Link
            key={item.key}
            href={item.href}
            data-tour={item.tour}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center flex-1 min-w-0 h-14 rounded-xl transition-colors ${
              isActive ? "text-brand" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className={`w-5 h-5 mb-1 ${isActive ? "fill-brand/20" : ""}`} />
            <span className="text-[11px] font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
