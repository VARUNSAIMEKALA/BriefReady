"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { api, values } from "@/lib/client";
import { money, prompts } from "@/lib/engine";
import { toast } from "sonner";
import { Exports, Preview } from "./Exports";
export function Legal({ route }: { route: string }) {
  return (
    <main className="center paper stack">
      <Brand />
      <h1>{route === "privacy" ? "Privacy" : "Terms of use"}</h1>
      {route === "privacy"
        ? "Personal data is stored in your workspace. Local organiser text stays in your browser. Configured workspaces may send project text to Gemini. Anyone with an active review link can read its proposal. Delete your workspace from Settings."
        : "Use only content you have permission to process. Review all machine suggestions. Estimates are indicative. Scope approvals are product records, not certified digital signatures."}
    </main>
  );
}
import { useSearchParams } from "next/navigation";
export function Auth({
  route,
  mode,
  missing = [],
}: {
  route: string;
  mode: string;
  missing?: string[];
}) {
  const login = route === "login",
    sign = route === "signup",
    forgot = route === "forgot-password",
    reset = route === "reset-password";
  const [busy, set] = useState(false),
    [visible, show] = useState(false),
    [message, note] = useState(""),
    [email, write] = useState("");
  const cloud = mode === "supabase";
  const expired = useSearchParams().has("expired");
  async function submit(op: string, password?: string) {
    if (busy) return;
    set(true);
    note("");
    try {
      const data = await api<{ next?: string; message?: string }>(
        { op, email: op === "google" || reset ? undefined : email, password },
        "auth",
      );
      if (data.next) {
        if (op !== "google")
          localStorage.setItem("br-account", crypto.randomUUID());
        location.assign(data.next);
      } else note(data.message || "Check your email.");
    } catch (e) {
      note((e as Error).message);
    } finally {
      set(false);
    }
  }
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
      {expired && (
        <p role="alert">
          This link is invalid or expired. Request a fresh link in this browser.
        </p>
      )}
      {mode === "missing" && (
        <p role="status">
          Account access requires Supabase configuration
          {missing.length > 0 && missing.length < 3
            ? " (missing: " + missing.join(", ") + ")"
            : ""}
          . You can still organise a request privately on this device.
        </p>
      )}
      {mode === "local" && (
        <p>
          Local accounts on this server · Google, verification and email
          recovery require Supabase.
        </p>
      )}
      {(login || sign) && (
        <Button
          secondary
          disabled={busy || !cloud}
          onClick={() => submit("google")}
        >
          Continue with Google
        </Button>
      )}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          submit(route, values(e.currentTarget).password);
        }}
      >
        {!reset && (
          <label>
            Email
            <input
              name="email"
              autoComplete="email"
              type="email"
              value={email}
              onChange={(e) => write(e.target.value)}
              required
            />
          </label>
        )}
        {!forgot && (
          <>
            <label>
              Password
              <input
                name="password"
                type={visible ? "text" : "password"}
                autoComplete={login ? "current-password" : "new-password"}
                required
                minLength={8}
                maxLength={128}
              />
            </label>
            <button type="button" onClick={() => show(!visible)}>
              {visible ? "Hide" : "Show"} password
            </button>
          </>
        )}
        <Button
          disabled={busy || mode === "missing" || (!cloud && (forgot || reset))}
        >
          {busy
            ? "Working…"
            : login
              ? "Sign in"
              : sign
                ? "Sign up"
                : forgot
                  ? "Send recovery link"
                  : "Update password"}
        </Button>
      </form>
      <p role="status">{message}</p>
      <div className="row">
        <Link href={login ? "/signup" : "/login"}>
          {login ? "Create account" : "Sign in"}
        </Link>
        {login && <Link href="/forgot-password">Forgot password?</Link>}
        {cloud && (sign || login) && (
          <button disabled={busy || !email} onClick={() => submit("resend")}>
            Resend verification
          </button>
        )}
      </div>
      <Link href="/#organise">Organise a request locally ↗</Link>
    </main>
  );
}
type Proposal = {
  kind: string;
  rich?: import("@/lib/content").Content;
  draftOnly: boolean;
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
          <Preview text={a.doc} rich={a.rich} />
          <Exports
            text={a.doc}
            label={a.state}
            token={token}
            name={a.name + "-" + a.kind + "-v" + a.version}
          />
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
                {a.draftOnly ? (
                  <p>Draft review · feedback only</p>
                ) : (
                  <Button disabled={busy} value="Approved">
                    Approve scope
                  </Button>
                )}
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
