"use client";
import { useHydrated } from "@/hooks/useHydrated";
import Image from "next/image";
import { IconButton, IconLink } from "@/components/ui/Tip";
import BrandIcon from "@/components/BrandIcon";


import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { createClient } from "@/utils/supabase/client";
import {
  ChevronDown, ChevronRight, LogOut,
  Sun, Moon, Library, Wrench, Settings, BookOpen, BookMarked, Languages, Map, Users,
  Menu, PanelLeftClose, LayoutDashboard, GraduationCap, ShieldAlert, MessageSquareText, Search,
  type LucideIcon,
} from "lucide-react";
import { MENU_GROUPS } from "@/lib/menu-config";
import { PRIMARY_DESTINATIONS, activeNavKey, type NavIcon } from "@/lib/primary-nav";
import { learningRoomNav, moreItems, parseRoomOpenState, roomIsOpen, roomHoldsPath, SIDEBAR_ROOMS_KEY } from "@/lib/room-nav";
import { useCourseVisible, useStudyVisible } from "@/components/CourseVisibility";
import WotdCard from "@/components/wotd/WotdCard";
import { openFeatureSearch } from "@/components/FeatureSearch";

const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  home: LayoutDashboard,
  map: Map,
  "book-open": BookOpen,
  "book-marked": BookMarked,
  menu: Menu,
};

const ROOM_NAV_ICONS: Record<string, LucideIcon> = {
  "belajar-dasar": GraduationCap,
  "baca-sastra": BookOpen,
  terjemah: Languages,
  koleksi: BookMarked,
};

interface SidebarProps {
  userEmail?: string;
  userName?: string;
  userAvatar?: string;
}

export default function Sidebar({ userEmail, userName, userAvatar }: SidebarProps) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const courseVisible = useCourseVisible();
  const studyVisible = useStudyVisible();
  const supabase = createClient();
  
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarChoice, setSidebarChoice] = useState({path:pathname,open:false});
  const isSidebarOpen=sidebarChoice.path===pathname?sidebarChoice.open:!isMobile;
  const setIsSidebarOpen=(open:boolean)=>setSidebarChoice({path:pathname,open});


  const [localAvatar, setLocalAvatar] = useState(userAvatar);
  const [localName, setLocalName] = useState(userName);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Auto-close sidebar on mobile, open on desktop
  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      setSidebarChoice({path:window.location.pathname,open:!mobile});
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setLocalAvatar(user.user_metadata?.avatar_url);
      setLocalName(user.user_metadata?.full_name);
      
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      if (profile?.role === 'admin') {
        setIsAdmin(true);
      }
    }
    loadProfile();
  }, [supabase]);


  const activeKey = activeNavKey(pathname);
  const menu = MENU_GROUPS.flatMap((g) => g.items);
  const rooms = learningRoomNav(menu, courseVisible, studyVisible);
  const more = moreItems(menu, courseVisible, studyVisible);
  const inMore = pathname.startsWith("/ruang/komunitas");
  const [moreOpen, setMoreOpen] = useState<boolean | null>(null);
  const moreOpenEffective = moreOpen ?? inMore;

  // R2: buka/tutup tiap ruang diingat per perangkat; ruang yang memuat halaman aktif selalu terbuka.
  const [savedRooms, setSavedRooms] = useState<Record<string, boolean>>({});
  useEffect(() => {
    // Dibaca setelah hidrasi lewat timer (bukan setState sinkron di effect) agar HTML server dan klien cocok.
    const t = setTimeout(() => {
      try {
        setSavedRooms(parseRoomOpenState(window.localStorage.getItem(SIDEBAR_ROOMS_KEY)));
      } catch {
        /* penyimpanan terblokir */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);
  const toggleRoom = (slug: string, currentlyOpen: boolean) => {
    const next = { ...savedRooms, [slug]: !currentlyOpen };
    setSavedRooms(next);
    try {
      window.localStorage.setItem(SIDEBAR_ROOMS_KEY, JSON.stringify(next));
    } catch {
      /* abaikan */
    }
  };

  const mounted = useHydrated();

  return (
    <>
      {/* Mode diciutkan (R6): rel ikon sempit; tiap ruang tampil sebagai ikon ber-tooltip yang membuka /ruang/<slug> */}
      {!isSidebarOpen && (
        <nav aria-label="Navigasi ringkas" data-testid="sidebar-rail" className="hidden lg:flex w-14 shrink-0 flex-col items-center gap-2 py-4 border-r-2 border-foreground bg-muted z-40">
          <IconButton
            onClick={() => setIsSidebarOpen(true)}
            className="w-11 h-11 flex items-center justify-center rounded-control hover:bg-card transition-colors group"
            tip="Buka menu"
            aria-label="Buka menu"
          >
            <Menu className="w-5 h-5 text-foreground group-hover:text-brand-ink transition-colors" />
          </IconButton>
          <IconLink href="/tools/a-z-dictionary" tip="Word Lookup A–Z" aria-current={pathname === "/tools/a-z-dictionary" ? "page" : undefined}
            className={`w-12 h-12 flex items-center justify-center rounded-control transition-colors ${pathname === "/tools/a-z-dictionary" ? "bg-brand-tint text-brand-ink" : "text-muted-foreground hover:bg-card hover:text-foreground"}`}>
            <Library className="w-5 h-5" aria-hidden="true" />
          </IconLink>
          {rooms.map((room) => {
            const Icon = ROOM_NAV_ICONS[room.slug] ?? BookOpen;
            const active = pathname !== "/tools/a-z-dictionary" && (pathname === `/ruang/${room.slug}` || roomHoldsPath(room, pathname));
            return (
              <IconLink
                key={room.slug}
                href={`/ruang/${room.slug}`}
                tip={room.groupTitle.split(" · ")[0]}
                aria-label={room.groupTitle}
                aria-current={active ? "page" : undefined}
                className={`w-11 h-11 flex items-center justify-center rounded-control transition-colors ${active ? "bg-brand-tint text-brand-ink" : "text-muted-foreground hover:bg-card hover:text-foreground"}`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </IconLink>
            );
          })}
        </nav>
      )}

      <aside className={`hidden lg:flex transition-all duration-300 ease-in-out border-r-2 border-foreground bg-muted flex-col relative z-40 h-full ${
        isSidebarOpen ? "w-72 translate-x-0" : "w-0 -translate-x-full opacity-0 overflow-hidden border-none"
      }`}>
        <div className="p-6 shrink-0 flex items-center justify-between">
          <h2 className="text-2xl font-serif font-medium text-brand-ink flex items-center gap-2 whitespace-nowrap">
            <BrandIcon size={24} />
            Literary Lab
          </h2>
          <div className="flex items-center gap-1">
            <IconButton
              onClick={() => setIsSidebarOpen(false)}
              className="p-2 bg-muted rounded-control hover:bg-muted transition-colors text-muted-foreground hover:text-danger"
              tip="Tutup Menu"
            >
              <PanelLeftClose className="w-4 h-4" />
            </IconButton>
            <button 
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 bg-muted rounded-control hover:bg-muted transition-colors text-muted-foreground hover:text-brand-ink"
            >
              {mounted ? (theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />) : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

      <div className="px-6 mb-4">
        <WotdCard />
      </div>

      <div className="flex-1 overflow-y-auto px-4 custom-scrollbar">
        <div className="space-y-2 pb-8">

          {/* Pencarian fitur (Ctrl+K). Di Peta Belajar hanya "Cari di materi" yang tampil (S10); Ctrl+K tetap bekerja. */}
          {pathname !== "/belajar" && (
            <button
              type="button"
              onClick={openFeatureSearch}
              className="w-full flex items-center gap-3 px-4 min-h-[48px] rounded-control border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
              <span className="font-semibold flex-1 text-left">Cari fitur</span>
              <kbd className="text-[11px] border border-border rounded px-1.5 py-0.5">Ctrl K</kbd>
            </button>
          )}

          {/* Empat tujuan utama v6 (lib/primary-nav.ts): Beranda · Belajar · Baca · Kata */}
          {PRIMARY_DESTINATIONS.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const active = item.key === activeKey;
            return (
              <Link
                key={item.key}
                href={item.href}
                data-tour={item.tour}
                aria-current={active ? "page" : undefined}
                className={`w-full flex items-center gap-3 px-4 min-h-[48px] rounded-control border-2 transition-colors ${
                  active ? "border-foreground bg-brand-tint text-brand-ink" : "border-transparent text-foreground hover:bg-card"
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="font-semibold">{item.key === "belajar" ? "Belajar (Peta)" : item.label}</span>
              </Link>
            );
          })}

          <p className="px-4 pt-4 text-xs font-semibold text-muted-foreground">Alat</p>

          <Link
            href="/ruang/terjemah"
            aria-current={pathname.startsWith("/ruang/terjemah") ? "page" : undefined}
            className={`w-full flex items-center gap-3 px-4 min-h-[48px] rounded-control border-2 transition-colors ${
              pathname.startsWith("/ruang/terjemah") ? "border-foreground bg-brand-tint text-brand-ink" : "border-transparent text-foreground hover:bg-card"
            }`}
          >
            <Languages className="w-5 h-5" aria-hidden="true" />
            <span className="font-semibold">Terjemahkan</span>
          </Link>

          <Link
            href="/tools/a-z-dictionary"
            aria-current={pathname === "/tools/a-z-dictionary" ? "page" : undefined}
            className={`w-full flex items-center gap-3 px-4 min-h-[48px] rounded-control border-2 transition-colors ${
              pathname === "/tools/a-z-dictionary" ? "border-foreground bg-brand-tint text-brand-ink" : "border-transparent text-foreground hover:bg-card"
            }`}
          >
            <Library className="w-5 h-5" aria-hidden="true" />
            <span className="font-semibold">Word Lookup A–Z</span>
          </Link>

          <Link
            href="/tools"
            aria-current={pathname === "/tools" ? "page" : undefined}
            className={`w-full flex items-center gap-3 px-4 min-h-[48px] rounded-control border-2 transition-colors ${
              pathname === "/tools" ? "border-foreground bg-brand-tint text-brand-ink" : "border-transparent text-foreground hover:bg-card"
            }`}
          >
            <Wrench className="w-5 h-5" aria-hidden="true" />
            <span className="font-semibold">Kotak alat</span>
          </Link>

          {/* Pintu masuk asisten AI (rute /lingowise), dinamai Tanya Kala */}
          <Link
            href="/lingowise"
            data-tour="tanya-kala"
            aria-current={pathname.startsWith("/lingowise") ? "page" : undefined}
            className={`w-full flex items-center gap-3 px-4 py-2.5 min-h-[48px] rounded-control border-2 transition-colors ${
              pathname.startsWith("/lingowise") ? "border-foreground bg-brand-tint" : "border-transparent hover:bg-card"
            }`}
          >
            <MessageSquareText className="w-5 h-5 text-brand-ink" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="font-semibold text-foreground">Tanya Kala</span>
              <span className="text-xs font-normal text-muted-foreground leading-snug">Tanya soal bahasa dan sastra.</span>
            </span>
          </Link>

          {/* Ruang I–III (R1): tampil langsung di desktop, sama dengan /menu di HP; tiap ruang bisa dibuka/ditutup */}
          <p className="px-4 pt-4 text-xs font-semibold text-muted-foreground">Ruang</p>
          {rooms.map((room) => {
            const isRoomActive = pathname === `/ruang/${room.slug}`;
            const hasActiveChild = roomHoldsPath(room, pathname) && !isRoomActive;
            const isOpen = roomIsOpen(room, pathname, savedRooms);
            const panelId = `sidebar-room-${room.slug}`;
            return (
              <div key={room.slug} data-testid={`room-${room.slug}`}>
                <div className="flex items-stretch">
                  <Link
                    href={`/ruang/${room.slug}`}
                    aria-current={isRoomActive ? "page" : undefined}
                    className={`flex-1 min-w-0 flex flex-col justify-center px-4 min-h-[48px] rounded-control transition-colors ${
                      isRoomActive ? "bg-brand-tint" : "hover:bg-card"
                    }`}
                  >
                    {room.eyebrow !== room.title && <span className={`text-xs font-semibold ${isRoomActive ? "text-brand-ink" : "text-muted-foreground"}`}>{room.eyebrow}</span>}
                    <span className={`font-serif text-base leading-tight ${hasActiveChild || isRoomActive ? "text-foreground font-medium" : "text-foreground"}`}>{room.title}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleRoom(room.slug, isOpen)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    aria-label={`${isOpen ? "Ciutkan" : "Buka"} daftar alat ${room.title}, ${room.count} alat`}
                    className="min-w-11 shrink-0 flex items-center justify-center gap-1 px-1 text-muted-foreground hover:text-foreground"
                  >
                    <span className="text-xs tabular-nums" aria-hidden="true">{room.count}</span>
                    {isOpen ? <ChevronDown className="w-4 h-4" aria-hidden="true" /> : <ChevronRight className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>

                {isOpen && (
                  <div id={panelId} className="ml-4 pl-3 border-l border-border mb-2">
                    {room.sections.map((section) => (
                      <div key={section.title} className="mb-1">
                        <p className="px-3 pt-2 pb-0.5 text-xs font-semibold text-muted-foreground">{section.title}</p>
                        <div className="space-y-0.5">
                          {section.items.filter((item) => item.path !== "/tools/a-z-dictionary").map((item) => {
                            const isActive = pathname === item.path;
                            return (
                              <Link
                                key={item.path}
                                href={item.path}
                                aria-current={isActive ? "page" : undefined}
                                className={`block text-sm py-2 px-3 min-h-[44px] rounded-control transition-colors ${
                                  isActive ? "bg-brand-tint text-brand-ink font-semibold" : "text-muted-foreground hover:bg-card hover:text-foreground"
                                }`}
                              >
                                {item.name}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Lainnya (R4): hanya yang di luar ruang belajar, sama dengan "Lainnya" di /menu HP */}
          <button
            type="button"
            onClick={() => setMoreOpen(!moreOpenEffective)}
            aria-expanded={moreOpenEffective}
            className="w-full flex items-center gap-3 px-4 pt-4 min-h-[48px] text-left"
          >
            <span className="flex-1 text-xs font-semibold text-muted-foreground">Lainnya</span>
            {moreOpenEffective ? <ChevronDown className="w-4 h-4 text-muted-foreground" aria-hidden="true" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" aria-hidden="true" />}
          </button>

          {moreOpenEffective && (
            <div className="space-y-0.5">
              {more.map((item) => {
                const isActive = pathname === item.path || pathname.startsWith("/ruang/komunitas");
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    aria-current={pathname === item.path ? "page" : undefined}
                    className={`flex items-center gap-3 px-4 min-h-[44px] rounded-control text-sm transition-colors ${
                      isActive && pathname === item.path ? "bg-brand-tint text-brand-ink font-semibold" : "text-foreground hover:bg-card"
                    }`}
                  >
                    {item.name}
                  </Link>
                );
              })}
              <Link
                href="/ruang/komunitas"
                aria-current={pathname === "/ruang/komunitas" ? "page" : undefined}
                className="flex items-center gap-3 px-4 min-h-[44px] rounded-control text-sm text-foreground hover:bg-card"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span className="font-semibold">Komunitas</span>
              </Link>
            </div>
          )}

          {isAdmin && (
            <Link
              href="/admin"
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
              className={`w-full flex items-center gap-3 px-4 min-h-[48px] rounded-control transition-colors ${
                pathname.startsWith("/admin") ? "bg-danger-tint" : "hover:bg-card"
              }`}
            >
              <ShieldAlert className="w-5 h-5 text-danger" aria-hidden="true" />
              <span className="font-semibold text-foreground">Admin Panel</span>
            </Link>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-border shrink-0 bg-background flex items-center justify-between gap-2">
        <Link href="/profile" className="flex items-center gap-3 hover:bg-muted p-2 rounded-control transition-colors flex-1 overflow-hidden group">
          {localAvatar ? (
            <Image unoptimized loading="eager" width={128} height={128} src={localAvatar} alt="User Avatar" className="w-10 h-10 rounded-full object-cover border border-foreground/10" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-brand-tint border border-brand/20 flex items-center justify-center text-brand-ink font-bold text-lg">
              {localName?.charAt(0) || "U"}
            </div>
          )}
          
          <div className="flex flex-col text-left overflow-hidden">
            <span className="font-bold text-foreground text-sm truncate">{localName || "Pengguna"}</span>
            <span className="text-xs text-muted-foreground truncate">{userEmail}</span>
          </div>
        </Link>
        <div className="shrink-0 flex items-center">
          <IconLink href="/settings" className="p-2 rounded-control text-muted-foreground hover:text-brand-ink hover:bg-brand-tint transition-colors" tip="Pengaturan">
            <Settings className="w-4 h-4" />
          </IconLink>
          <form action="/auth/signout" method="post" className="m-0 p-0 flex">
            <IconButton type="submit" className="p-2 rounded-control text-muted-foreground hover:text-danger hover:bg-danger-tint transition-colors" tip="Keluar">
              <LogOut className="w-4 h-4" />
            </IconButton>
          </form>
        </div>
      </div>
    </aside>
    </>
  );
}
