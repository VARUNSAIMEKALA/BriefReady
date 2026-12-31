"use client";
import { useEffect, useState } from "react";
import { Brand } from "@/frontend/components/Brand";
import { Button } from "@/frontend/components/ui/button";
import { api } from "@/frontend/lib/client";
import { money, prompts } from "@/shared/engine";
import { toast } from "sonner";
import { Exports } from "./Exports";
export { Auth, Legal } from "./Auth";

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
                <textarea suppressHydrationWarning name="comment" maxLength={3000} />
              </label>
              {a.assets && (
                <label>
                  Optional image · up to 300 KB
                  <input
                    suppressHydrationWarning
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
                <Button suppressHydrationWarning disabled={busy} value="Approved">
                  Approve scope
                </Button>
                <Button
                  suppressHydrationWarning
                  secondary
                  disabled={busy}
                  value="Changes requested"
                >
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
