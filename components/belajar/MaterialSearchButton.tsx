"use client";

import { Search } from "lucide-react";
import { openFeatureSearch } from "@/components/FeatureSearch";

/** Tombol "Cari di materi" di Peta Belajar: membuka Ctrl+K langsung di mode materi. */
export default function MaterialSearchButton() {
  return (
    <button
      type="button"
      onClick={() => openFeatureSearch("materi")}
      className="w-full flex items-center gap-3 px-4 min-h-[48px] rounded-control border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
    >
      <Search className="w-5 h-5" aria-hidden="true" />
      <span className="font-semibold flex-1 text-left">Cari di materi</span>
      <kbd className="hidden sm:inline text-[11px] border border-border rounded px-1.5 py-0.5">Ctrl K</kbd>
    </button>
  );
}
