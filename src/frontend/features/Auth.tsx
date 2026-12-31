"use client";
import { useState } from "react";
import Link from "next/link";
import { Brand } from "@/frontend/components/Brand";
import { Button } from "@/frontend/components/ui/button";
import { auth, values } from "@/frontend/lib/client";
import { toast } from "sonner";

export function Legal({ route }: { route: string }) {
  return (
    <main className="center paper stack">
      <Brand />
      <h1>{route === "privacy" ? "Privacy" : "Terms of use"}</h1>
      {route === "privacy"
        ? "Demo data is stored on the host until reset or deleted. Use fictional information only. Configured workspaces may send project text to Gemini. Anyone with an active review link can read its proposal. Delete your workspace from Settings."
        : "Use only content you have permission to process. Review all machine suggestions. Estimates are indicative. Scope approvals are product records, not certified digital signatures."}
    </main>
  );
}

export function Auth({ route }: { route: string }) {
  const login = route === "login",
    sign = route === "signup",
    forgot = route === "forgot-password",
    reset = route === "reset-password";
  const [busy, set] = useState(false);
  return (
    <main className="center stack paper">
      <Brand />
      <h1>
        {login
          ? "Welcome back"
          : sign
            ? "Create your workspace"
            : forgot
              ? "Recover your account"
              : "Set a password"}
      </h1>
      {!auth && (
        <p>
          Account access requires Supabase configuration. You can explore all
          sample projects without an account.
        </p>
      )}
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!auth) return;
          const { email, password } = values(e.currentTarget);
          set(true);
          try {
            const redirectTo = location.origin + "/onboarding";
            const { error } = login
              ? await auth.auth.signInWithPassword({ email, password })
              : sign
                ? await auth.auth.signUp({
                    email,
                    password,
                    options: { emailRedirectTo: redirectTo },
                  })
                : forgot
                  ? await auth.auth.resetPasswordForEmail(email, {
                      redirectTo: location.origin + "/reset-password",
                    })
                  : await auth.auth.updateUser({ password });
            if (error) throw error;
            sessionStorage.removeItem("mode");
            if (sign || forgot) toast.success("Check your email to continue.");
            else location.assign(reset ? "/login" : "/dashboard");
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            set(false);
          }
        }}
      >
        {!reset && (
          <label>
            Email
            <input suppressHydrationWarning name="email" type="email" required />
          </label>
        )}
        {!forgot && (
          <label>
            Password
            <input
              suppressHydrationWarning
              name="password"
              type="password"
              required
              minLength={8}
            />
          </label>
        )}
        <Button suppressHydrationWarning disabled={!auth || busy}>
          {login
            ? "Sign in"
            : sign
              ? "Sign up"
              : forgot
                ? "Send recovery link"
                : "Update password"}
        </Button>
      </form>
      {(login || sign) && auth && (
        <Button
          suppressHydrationWarning
          secondary
          onClick={() => {
            sessionStorage.removeItem("mode");
            auth?.auth.signInWithOAuth({
              provider: "google",
              options: { redirectTo: location.origin + "/dashboard" },
            });
          }}
        >
          Continue with Google
        </Button>
      )}
      <div className="row">
        <Link href={login ? "/signup" : "/login"}>
          {login ? "Create account" : "Sign in"}
        </Link>
        {login && <Link href="/forgot-password">Forgot password?</Link>}
      </div>
      <Link href="/demo">Explore live demo ↗</Link>
    </main>
  );
}
