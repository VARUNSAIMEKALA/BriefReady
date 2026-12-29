"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { api, auth, values } from "@/lib/client";
import { money, prompts } from "@/lib/engine";
import { toast } from "sonner";
import { Exports } from "./Exports";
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
            <input name="email" type="email" required />
          </label>
        )}
        {!forgot && (
          <label>
            Password
            <input name="password" type="password" required minLength={8} />
          </label>
        )}
        <Button disabled={!auth || busy}>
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
type Proposal = {
  assets: boolean;
  name: string;
  client: string;
  doc: string;
  version: number;
  state: string;
  comment: string;
  estimate: { total: number; days: number };
  currency: string;
  features: string[];
  excluded: string[];
  questions: string[];
};
export function Portal({ token }: { token: string }) {
  const [a, set] = useState<Proposal>(),
    [error, err] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    api<Proposal>({ token }, "review")
      .then(set)
      .catch((e) => err(e.message));
  }, [token]);
  return (
    <main className="center wide stack paper">
      <Brand />
      {!a ? (
        error || "Opening proposal…"
      ) : (
        <>
          <small>
            Prepared for {a.client} · Version {a.version} · {a.state}
          </small>
          <h1>{a.name}</h1>
          <h3>
            {money(a.estimate.total, a.currency)} · {a.estimate.days} working
            days
          </h3>
          <p>Included · {a.features.join(", ")}</p>
          <p>Excluded · {a.excluded.join(", ") || "None"}</p>
          <article className="sheet">{a.doc}</article>
          <Exports text={a.doc} label={a.state} />
          {a.questions.map((k) => (
            <p key={k}>{prompts[k]}</p>
          ))}
          {a.state === "Pending" ? (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const state = (
                  (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement
                ).value;
                wait(true);
                try {
                  const form = new FormData(e.currentTarget),
                    file = form.get("asset") as File | null;
                  if (file && file.size > 300000) throw Error("Maximum 300 KB");
                  const asset = file?.size
                    ? await new Promise<string>((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () =>
                          resolve(String(reader.result).split(",")[1]);
                        reader.onerror = reject;
                        reader.readAsDataURL(file);
                      })
                    : undefined;
                  set(
                    await api<Proposal>(
                      { token, state, comment: form.get("comment"), asset },
                      "review",
                    ),
                  );
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  wait(false);
                }
              }}
            >
              <label>
                Comments or answers
                <textarea name="comment" maxLength={3000} />
              </label>
              {a.assets && (
                <label>
                  Optional image · up to 300 KB
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    name="asset"
                  />
                </label>
              )}
              <small>
                Your decision records this version of the scope. This is not a
                certified digital signature.
              </small>
              <div className="row">
                <Button disabled={busy} value="Approved">
                  Approve scope
                </Button>
                <Button secondary disabled={busy} value="Changes requested">
                  Request changes
                </Button>
              </div>
            </form>
          ) : (
            <p>
              {a.state} · {a.comment}
            </p>
          )}
        </>
      )}
    </main>
  );
}
