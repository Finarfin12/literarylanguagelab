"use client";
import { IconButton } from "@/components/ui/Tip";

import { X, BookmarkPlus, Trash2, Highlighter } from "lucide-react";
import ResponsivePanel from "@/components/ui/ResponsivePanel";

type Bookmark = {
  id: string;
  position: number;
  quoteText?: string;
  note?: string;
  color?: string;
  type: "highlight" | "bookmark";
  label?: string;
};

interface BookmarkSidebarProps {
  open: boolean;
  bookmarks: Bookmark[];
  onGoTo: (position: number) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export default function BookmarkSidebar({ open, bookmarks, onGoTo, onDelete, onClose }: BookmarkSidebarProps) {
  const highlights = bookmarks.filter((b) => b.type === "highlight");
  const bookmarksOnly = bookmarks.filter((b) => b.type === "bookmark");

  return (
    <ResponsivePanel open={open} onClose={onClose} label="Bookmarks" width="320px">
      <div className="p-4 border-b border-border flex items-center justify-between shrink-0">
        <h3 className="font-bold text-foreground flex items-center gap-2">
          <BookmarkPlus className="w-4 h-4 text-brand-ink" />
          Bookmarks
        </h3>
        <IconButton tip="Tutup" onClick={onClose} aria-label="Tutup" className="p-2.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground">
          <X className="w-4 h-4" />
        </IconButton>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {bookmarksOnly.length === 0 && highlights.length === 0 && (
          <p className="text-sm text-muted-foreground text-center mt-10">
            Belum ada bookmark. Pilih teks lalu klik bookmark untuk menandai.
          </p>
        )}

        {bookmarksOnly.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Bookmark</h4>
            <div className="space-y-2">
              {bookmarksOnly.map((b) => (
                <div
                  key={b.id}
                  className="bg-muted rounded-xl p-3 cursor-pointer hover:bg-brand-tint transition-colors group"
                  onClick={() => onGoTo(b.position)}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-foreground">{b.label || `Posisi ${b.position}`}</span>
                    <IconButton tip="Hapus penanda"
                      onClick={(e) => { e.stopPropagation(); onDelete(b.id); }}
                      className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-danger transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </IconButton>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {highlights.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Highlight</h4>
            <div className="space-y-2">
              {highlights.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl p-3 cursor-pointer hover:bg-brand-tint transition-colors group border-l-4"
                  style={{ borderLeftColor: h.color || "#FFEB3B", backgroundColor: `${h.color || "#FFEB3B"}10` }}
                  onClick={() => onGoTo(h.position)}
                >
                  <p className="text-sm text-foreground italic line-clamp-3 mb-1">"{h.quoteText}"</p>
                  {h.note && <p className="text-xs text-muted-foreground">{h.note}</p>}
                  <IconButton tip="Hapus penanda"
                    onClick={(e) => { e.stopPropagation(); onDelete(h.id); }}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-danger transition-all mt-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </IconButton>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ResponsivePanel>
  );
}
