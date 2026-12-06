import { NextResponse } from "next/server";
import { kalaWordHref } from "@/lib/kala-entry";

/** Native GET form: preserve word-context navigation without JavaScript. */
export function GET(request: Request) {
  const url = new URL(request.url);
  return NextResponse.redirect(new URL(kalaWordHref(url.searchParams.get("kata")), url));
}
