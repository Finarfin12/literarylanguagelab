import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { validateSimplifyInput } from "@/lib/simplify-rules";
import { simplifyForUser } from "@/lib/simplify-service";

export async function POST(req: Request) {
  try {
    const authResult = await requireUser();
    if (authResult instanceof NextResponse) {
      return authResult;
    }
    const input = validateSimplifyInput(await req.json().catch(() => null));
    if (!input) return NextResponse.json({ error: "Pilih level A1–C1 dan isi teks 1–2.000 karakter." }, { status: 400 });
    const result = await simplifyForUser(input.text, input.level, authResult.user.id);
    return result instanceof Response ? result : NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Simplify Text Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
