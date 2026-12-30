import { NextRequest, NextResponse } from "next/server";
import { sessionClient, supabaseReady } from "@/services/account";
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams,
    code = q.get("code"),
    base = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
  if (code && supabaseReady()) {
    const { error } = await (
      await sessionClient()
    ).auth.exchangeCodeForSession(code);
    if (!error)
      return NextResponse.redirect(
        new URL(
          q.get("reset") === "1" ? "/reset-password" : "/dashboard",
          base,
        ),
      );
  }
  return NextResponse.redirect(new URL("/login?expired=1", base));
}
