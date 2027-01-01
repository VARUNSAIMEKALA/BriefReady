"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Brand } from "@/frontend/components/Brand";
import { GoogleButton } from "@/frontend/components/GoogleButton";
import { Button } from "@/frontend/components/ui/button";
import { auth, clearAuthCache, values } from "@/frontend/lib/client";
import { toast } from "sonner";

export function Legal({ route }: { route: string }) {
  return (
    <main className="center paper stack">
      <Brand />
      <h1>{route === "privacy" ? "Privacy" : "Terms of use"}</h1>
      <p>
        {route === "privacy"
          ? "Demo data is stored on the host until reset or deleted. Use fictional information only. Configured workspaces may send project text to Gemini. Anyone with an active review link can read its proposal. Delete your workspace from Settings."
          : "Use only content you have permission to process. Review all machine suggestions. Estimates are indicative. Scope approvals are product records, not certified digital signatures."}
      </p>
      <div className="row">
        <Link href="/">Back to home</Link>
        <Link href="/login">Sign in</Link>
      </div>
    </main>
  );
}

function AuthStatusBanner() {
  const params = useSearchParams();
  const authError = params.get("auth_error");
  const expired = params.get("expired");
  if (!authError && !expired) return null;
  const message =
    authError === "cancelled"
      ? "Google sign-in was cancelled. You can try again whenever you are ready."
      : authError === "oauth"
        ? "Could not complete Google sign-in. Confirm Supabase Google provider settings and redirect URLs, then retry."
        : "Your session has expired. Please sign in again.";
  return (
    <p className="authAlert" role="alert">
      {message}
    </p>
  );
}

export function Auth({ route }: { route: string }) {
  const login = route === "login",
    sign = route === "signup",
    forgot = route === "forgot-password",
    reset = route === "reset-password";
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resetChecked, setResetChecked] = useState(!reset);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);

  useEffect(() => {
    if (!reset || !auth) return;
    let active = true;
    auth.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setHasRecoverySession(Boolean(data.session));
        setResetChecked(true);
      })
      .catch(() => {
        if (!active) return;
        setHasRecoverySession(false);
        setResetChecked(true);
      });
    return () => {
      active = false;
    };
  }, [reset]);

  async function handleGoogle() {
    if (!auth) return;
    setGoogleBusy(true);
    try {
      sessionStorage.removeItem("mode");
      const { error } = await auth.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: location.origin + "/auth/callback?next=/dashboard",
          scopes: "openid email profile",
          queryParams: {
            prompt: "select_account",
            access_type: "online",
          },
        },
      });
      if (error) throw error;
    } catch (e) {
      setGoogleBusy(false);
      toast.error((e as Error).message || "Google sign-in failed.");
    }
  }

  async function handleResend() {
    if (!auth) return;
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error("Enter your email address first.");
      return;
    }
    setResending(true);
    try {
      const { error } = await auth.auth.resend({
        type: "signup",
        email: trimmed,
        options: {
          emailRedirectTo: location.origin + "/auth/callback?next=/onboarding",
        },
      });
      if (error) throw error;
      toast.success("Verification email sent. Check your inbox.");
    } catch (e) {
      toast.error(
        (e as Error).message || "Could not resend verification email.",
      );
    } finally {
      setResending(false);
    }
  }

  const missingRecovery = reset && auth && resetChecked && !hasRecoverySession;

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
      <Suspense fallback={null}>
        <AuthStatusBanner />
      </Suspense>
      {!auth && (
        <p className="authNote">
          Email and Google Sign-In require Supabase configuration
          (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).
          You can explore all sample projects in the live demo without an
          account.
        </p>
      )}
      {missingRecovery && (
        <div className="authAlert stack" role="alert">
          <p>
            No active password recovery session was found. Open the recovery
            link from your email or request a new one.
          </p>
          <Link href="/forgot-password">Request a new recovery link →</Link>
        </div>
      )}
      {(login || sign) && (
        <>
          <GoogleButton
            label={sign ? "Sign up with Google" : "Continue with Google"}
            disabled={!auth || busy}
            loading={googleBusy}
            onClick={() => void handleGoogle()}
          />
          {!auth && (
            <small>
              Google Sign-In activates once Supabase and the Google OAuth
              provider are configured.
            </small>
          )}
          <div className="authDivider" role="separator">
            <span>or continue with email</span>
          </div>
        </>
      )}
      {!missingRecovery && (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!auth) return;
            const formData = values(e.currentTarget);
            const submittedEmail = (formData.email ?? email).trim();
            const password = formData.password || "";
            setBusy(true);
            try {
              const { error } = login
                ? await auth.auth.signInWithPassword({
                    email: submittedEmail,
                    password,
                  })
                : sign
                  ? await auth.auth.signUp({
                      email: submittedEmail,
                      password,
                      options: {
                        emailRedirectTo:
                          location.origin + "/auth/callback?next=/onboarding",
                      },
                    })
                  : forgot
                    ? await auth.auth.resetPasswordForEmail(submittedEmail, {
                        redirectTo:
                          location.origin +
                          "/auth/callback?next=/reset-password",
                      })
                    : await auth.auth.updateUser({ password });
              if (error) throw error;
              sessionStorage.removeItem("mode");
              if (sign || forgot) {
                toast.success("Check your email to continue.");
              } else {
                clearAuthCache();
                try {
                  localStorage.setItem("br-account", crypto.randomUUID());
                } catch {
                  // Ignore storage restrictions.
                }
                location.assign(reset ? "/login" : "/dashboard");
              }
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {!reset && (
            <div className="stack" style={{ gap: 4 }}>
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                suppressHydrationWarning
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}
          {!forgot && (
            <div className="stack" style={{ gap: 4 }}>
              <label htmlFor="auth-password">Password</label>
              <div className="passwordField">
                <input
                  id="auth-password"
                  suppressHydrationWarning
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={login ? "current-password" : "new-password"}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  className="passwordToggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          )}
          <Button
            suppressHydrationWarning
            disabled={!auth || busy || googleBusy}
          >
            {login
              ? "Sign in"
              : sign
                ? "Sign up"
                : forgot
                  ? "Send recovery link"
                  : "Update password"}
          </Button>
        </form>
      )}
      {(login || sign) && auth && (
        <button
          type="button"
          className="textLinkBtn"
          disabled={resending || busy}
          onClick={() => void handleResend()}
        >
          {resending ? "Sending verification…" : "Resend verification email"}
        </button>
      )}
      <div className="row spread">
        <Link href={login ? "/signup" : "/login"}>
          {login ? "Create account" : "Sign in"}
        </Link>
        {login && <Link href="/forgot-password">Forgot password?</Link>}
      </div>
      <div className="row spread">
        <Link href="/demo">Explore live demo ↗</Link>
        <Link href="/">Back to home</Link>
      </div>
    </main>
  );
}
