"use client";

import { usePathname } from "next/navigation";
import { isReaderPath } from "@/lib/reader-path";

/** Area utama dashboard dengan latar kertas bertitik (D1), kecuali di halaman baca. */
export default function PaperMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return <main className={`flex-1 overflow-y-auto relative pb-16 lg:pb-0 ${isReaderPath(pathname) ? "" : "paper-dots"}`}>{children}</main>;
}
