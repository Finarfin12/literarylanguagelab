"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { clearJourneyBrowserPositions } from "@/lib/lesson-journey/contracts";
/** Covers client and server sign-out redirects; never touches other app storage. */
export default function JourneyPositionGuard() {
  const pathname=usePathname();
  useEffect(()=>{if(pathname==="/login")clearJourneyBrowserPositions(()=>window.sessionStorage);},[pathname]);
  return null;
}
