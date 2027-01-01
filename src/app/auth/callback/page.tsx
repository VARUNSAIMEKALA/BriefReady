"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Brand } from "@/frontend/components/Brand";
import { auth } from "@/frontend/lib/client";

function safeNext(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\"))
    return "/dashboard";
  return raw;
}

function CallbackInner() {
  const params = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function finish() {
      const oauthError = params.get("error");
      if (oauthError) {
        const reason = oauthError === "access_denied" ? "cancelled" : "oauth";
        location.replace("/login?auth_error=" + reason);
        return;
      }
      if (!auth) {
        if (active)
          setError(
            "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
          );
        return;
      }
      const next = safeNext(params.get("next"));
      const code = params.get("code");
      if (code) {
        const { error: exchangeError } =
          await auth.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          location.replace("/login?auth_error=oauth");
          return;
        }
      } else {
        // Wait briefly for implicit-flow hash fragment parsing in Supabase client
        const { data, error: sessionError } = await auth.auth.getSession();
        if (sessionError || !data.session) {
          location.replace("/login?expired=1");
          return;
        }
      }
      sessionStorage.removeItem("mode");
      try {
        localStorage.setItem("br-account", crypto.randomUUID());
      } catch {
        // Ignore storage restrictions.
      }
      location.replace(next);
    }
    void finish();
    return () => {
      active = false;
    };
  }, [params]);

  return (
    <main className="center paper stack">
      <Brand />
      <h1>Completing sign-in</h1>
      {error ? (
        <>
          <p role="alert">{error}</p>
          <Link href="/login">Return to sign in</Link>
        </>
      ) : (
        <p role="status">Verifying your account session…</p>
      )}
    </main>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="center paper stack">
          <Brand />
          <p role="status">Verifying your account session…</p>
        </main>
      }
    >
      <CallbackInner />
    </Suspense>
  );
}
