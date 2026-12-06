"use client";
import { IconButton, IconLink } from "@/components/ui/Tip";


import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { HelpCircle, MessageSquare, Search } from "lucide-react";
import { openFeatureSearch } from "@/components/FeatureSearch";
import { createClient } from "@/utils/supabase/client";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";

export default function TopActions({ className }: { className?: string }) {
  const supabase = createClient();
  const pathname = usePathname();
  const unreadMessages = useUnreadMessages();

  // Hide global TopActions on specific pages that manually place it
  if (!className && pathname && (pathname.startsWith('/library') || pathname.match(/^\/gutenberg\/.+/))) {
    return null;
  }

  return (
    <div className={className || "hidden lg:flex absolute top-4 right-4 z-30 items-center gap-3"}>
      {/* Pencarian fitur: pada tata letak dashboard (tanpa className) Sidebar sudah punya "Cari fitur", jadi tidak diulang di sini (S10) */}
      <IconButton
        type="button"
        onClick={openFeatureSearch}
        className={`${className ? "flex" : "hidden"} items-center justify-center w-10 h-10 sm:w-auto sm:px-4 sm:gap-2 bg-card border border-border rounded-full sm:rounded-control text-muted-foreground hover:text-foreground hover:border-brand/50 hover:bg-muted transition-all`}
        tip="Cari fitur"
      >
        <Search className="w-5 h-5 sm:w-4 sm:h-4" />
        <span className="hidden sm:inline font-medium text-sm">Cari</span>
      </IconButton>

      {/* Messages Inbox Button */}
      <IconLink
        href="/messages"
        className="relative flex items-center justify-center w-10 h-10 bg-card border border-border rounded-full text-muted-foreground hover:text-foreground hover:border-brand/50 hover:bg-muted transition-all "
        tip="Inbox Pesan"
      >
        <MessageSquare className="w-5 h-5" />
        {unreadMessages > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-on-brand shadow-sm ring-2 ring-card animate-in zoom-in">
            {unreadMessages > 99 ? '99+' : unreadMessages}
          </span>
        )}
      </IconLink>

      {/* Help Button */}
      <IconLink
        href="/help"
        className="flex items-center justify-center w-10 h-10 sm:w-auto sm:px-4 sm:gap-2 bg-card border border-border rounded-full sm:rounded-control text-muted-foreground hover:text-foreground hover:border-brand/50 hover:bg-muted transition-all "
        tip="Pusat Bantuan"
      >
        <HelpCircle className="w-5 h-5 sm:w-4 sm:h-4" />
        <span className="hidden sm:inline font-medium text-sm">Bantuan</span>
      </IconLink>
    </div>
  );
}
