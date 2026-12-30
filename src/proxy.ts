import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
// Refresh cookies before the read-only page render. Routes still verify identity.
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });
  if (
    url &&
    key &&
    request.cookies.getAll().some((c) => c.name.startsWith("sb-"))
  ) {
    const client = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (changes) => {
          for (const c of changes) request.cookies.set(c.name, c.value);
          response = NextResponse.next({ request });
          for (const c of changes)
            response.cookies.set(c.name, c.value, {
              ...c.options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith("https:"),
            });
          response.headers.set("Cache-Control", "private, no-store");
        },
      },
    });
    await client.auth.getClaims();
  }
  return response;
}
export const config = {
  matcher: "/((?!api/|auth/|_next/|ocr/|pdf.worker|favicon.ico).*)",
};
