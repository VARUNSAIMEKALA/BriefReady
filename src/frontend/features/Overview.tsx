import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import {
  ArrowUpRight,
  Stars,
  Folder,
  Mail,
  Clock,
  Stamp,
  GitBranch,
  Wallet,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { api, date, download, path, useWork, values } from "@/frontend/lib/client";
import {
  cost,
  current,
  money,
  Project,
  questions,
  readiness,
} from "@/shared/engine";
const metrics = [
  "Active projects",
  "New enquiries",
  "Awaiting replies",
  "Pending approvals",
  "Scope changes",
  "Estimated pipeline",
];
function filter(p: Project, i: number) {
  return [
    !p.archived,
    p.unread,
    p.messages.at(-1)?.out,
    p.links.some(
      (a) =>
        a.state === "Pending" &&
        a.version === p.version &&
        a.expires > Date.now(),
    ),
    current(p).some((r) => r.change && r.review !== "Accepted"),
    true,
  ][i];
}
export function Overview({ analytics }: { analytics: boolean }) {
  const { w, p } = useWork(),
    [days, set] = useState(0);
  const [now] = useState(Date.now);
  const list = w.projects.filter(
    (x) => !days || now - x.history.at(-1)!.at <= days * 86400000,
  );
  const hour = +new Date().toLocaleString("en-GB", {
    hour: "2-digit",
    timeZone: w.profile.timezone || "Asia/Kolkata",
  });
  const pending = list.flatMap((x) =>
    current(x).filter((r) => r.review !== "Accepted"),
  );
  const events = w.events.filter((e) => list.some((p) => p.id === e.pid));
  return (
    <>
      <div className="row spread">
        <div>
          <h1>
            {analytics
              ? "Analytics"
              : "Good " +
                (hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening") +
                ", " +
                (w.profile.name || "there") +
                "."}
          </h1>
          <small>Here is what needs your attention today.</small>
        </div>
        <select
          aria-label="Activity period"
          value={days}
          onChange={(e) => set(+e.target.value)}
        >
          <option value="0">All time</option>
          <option value="7">Active in 7 days</option>
          <option value="30">Active in 30 days</option>
        </select>
      </div>
      {!p ? (
        <div className="card stack">
          <Link href="/projects/new">Create your first project ↗</Link>
          <Link href="/projects/new">Import a conversation</Link>
          <Link href="/demo">Explore demo workspace</Link>
        </div>
      ) : (
        <>
          <div className="metrics">
            {[Folder, Mail, Clock, Stamp, GitBranch, Wallet].map((Icon, i) => (
              <Link
                key={i}
                className="card"
                href={"/projects?filter=" + i + "&days=" + days}
              >
                <small>
                  <Icon size={16} />
                  {metrics[i]}
                </small>
                <h2>
                  {i === 5
                    ? money(
                        list.reduce((s, p) => s + cost(p).total, 0),
                        w.profile.currency,
                      )
                    : list.filter((x) => filter(x, i)).length}
                </h2>
              </Link>
            ))}
          </div>
          <div className="brief stack">
            <div className="row">
              <Stars size={18} /> Daily brief ·{" "}
              {w.demo ? "Local rules" : "Workspace summary"}
            </div>
            <h2>
              {pending.length} requirements to review across {list.length}{" "}
              projects.
            </h2>
            {list[0] && (
              <Link href={"/inbox/" + list[0].id}>
                Open {list[0].client}’s conversation ↗
              </Link>
            )}
          </div>
          {analytics && (
            <div className="card stack">
              <h2>Communication</h2>
              {["Gmail", "WhatsApp", "Manual", "Document", "Transcript"].map(
                (c) => (
                  <div className="row spread" key={c}>
                    {c}
                    <strong>
                      {
                        list
                          .flatMap((x) => x.messages)
                          .filter((m) => m.channel === c).length
                      }
                    </strong>
                  </div>
                ),
              )}
              Approved projects ·{" "}
              {
                list.filter((x) => x.links.some((a) => a.state === "Approved"))
                  .length
              }{" "}
              / {list.length}
              <p>AI requests today · {w.profile.requests || 0}</p>
            </div>
          )}
          <div className="columns">
            <div className="card">
              <div className="row spread">
                <h2>Project readiness</h2>
                <Link href="/projects">View all ↗</Link>
              </div>
              {list.map((x) => (
                <Link className="item" href={path(x)} key={x.id}>
                  <div>
                    {x.name}
                    <small>
                      {x.client} · {questions(x).length} open questions
                    </small>
                  </div>
                  <span>
                    {readiness(x).percent ?? "—"}%{" "}
                    <progress value={readiness(x).percent || 0} max="100" />
                  </span>
                </Link>
              ))}
            </div>
            <div className="card">
              <h2>Recent conversations</h2>
              {list
                .slice()
                .sort(
                  (a, b) =>
                    (b.messages.at(-1)?.at || 0) - (a.messages.at(-1)?.at || 0),
                )
                .slice(0, 4)
                .map((x) => (
                  <Link className="item" href={"/inbox/" + x.id} key={x.id}>
                    <div>
                      {x.client} · {x.channel}
                      <small className="clip">
                        {x.messages.at(-1)?.text || "Start a conversation"}
                      </small>
                    </div>
                    <ArrowUpRight size={16} />
                  </Link>
                ))}
            </div>
            <div className="card">
              <h2>Activity</h2>
              {events.slice(0, 5).map((e, i) => (
                <Link
                  key={i}
                  className="item"
                  href={"/projects/" + e.pid + "/history"}
                >
                  {e.label}
                  <small>{date(e.at)}</small>
                </Link>
              ))}
            </div>
            <div className="card">
              <h2>Deadlines & documents</h2>
              {list.map((x) => (
                <Link key={x.id} className="item" href={path(x, "documents")}>
                  {x.name}
                  <small>
                    {current(x).find((r) => r.key === "deadline")?.title ||
                      "Date pending"}{" "}
                    · {x.doc ? x.kind : "No draft"}
                  </small>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
export function Directory({ clients, id }: { clients: boolean; id?: string }) {
  const { w } = useWork(),
    params = useSearchParams(),
    [term, set] = useState("");
  const f = Number(params.get("filter") ?? 5),
    days = Number(params.get("days"));
  const [now] = useState(Date.now);
  const list = w.projects.filter(
    (x) =>
      (!id || x.id === id) &&
      filter(x, f) &&
      (!days || now - x.history.at(-1)!.at <= days * 86400000) &&
      (x.name + x.client).toLowerCase().includes(term.toLowerCase()),
  );
  return (
    <>
      <h1>
        {clients ? "Clients" : params.has("filter") ? metrics[f] : "Projects"}
      </h1>
      <input
        placeholder="Find a client or project"
        aria-label="Filter"
        onChange={(e) => set(e.target.value)}
      />
      <div className="card">
        {list.map((x) => (
          <div className="item" key={x.id}>
            <Link
              href={
                clients && !id
                  ? "/clients/" + x.id
                  : path(
                      x,
                      f === 4
                        ? "scope"
                        : f === 3
                          ? "approvals"
                          : "requirements",
                    )
              }
            >
              {clients ? x.client : x.name}
              <small>
                {clients ? x.name : x.client} · {x.channel}
              </small>
            </Link>
            <Link href={"/inbox/" + x.id}>Conversation ↗</Link>
          </div>
        ))}
        {!list.length && "No matches"}
      </div>
    </>
  );
}
export function NewProject() {
  const { register, handleSubmit } = useForm<{
      name: string;
      client: string;
      text: string;
      channel: "Gmail" | "WhatsApp" | "Manual";
    }>(),
    { act, busy, w } = useWork(),
    router = useRouter();
  return (
    <form
      className="card stack wide"
      onSubmit={handleSubmit(async (v) => {
        const d = await act({ op: "create", ...v });
        if (d) router.push(path(d.projects[0]));
      })}
    >
      <h1>New project</h1>
      <label>
        Project name
        <input required maxLength={120} {...register("name")} />
      </label>
      <label>
        Client name
        <input required maxLength={120} {...register("client")} />
      </label>
      <label>
        Conversation source
        <select {...register("channel")}>
          <option>Manual</option>
          <option>WhatsApp</option>
          <option>Gmail</option>
        </select>
      </label>
      <label>
        Client message
        <textarea
          placeholder="Paste the original conversation…"
          {...register("text")}
        />
      </label>
      <small>
        {w.demo
          ? "Demo mode · fictional data only"
          : w.providers.Gemini || w.providers.Ollama
            ? "Configured AI provider will process this message."
            : "Local analysis"}
      </small>
      <Button disabled={busy}>
        {busy ? "Analysing…" : "Create & analyse"}
      </Button>
    </form>
  );
}
const steps = [
  ["Personal details", "name", "role", "photo"],
  ["Business", "organisation", "experience"],
  ["Skills", "skills", "technologies"],
  [
    "Pricing & availability",
    "rate",
    "day",
    "team",
    "currency",
    "timezone",
    "weekdays",
  ],
  ["Communication", "language", "workingHours", "limit"],
  ["Integrations"],
];
export function Profile({ onboarding }: { onboarding: boolean }) {
  const { w, act } = useWork(),
    [step, set] = useState(0),
    router = useRouter();
  const defaults: Record<string, string> = {
    rate: "1000",
    team: "1",
    day: "8",
    currency: "INR",
    timezone: "Asia/Kolkata",
    language: "English",
    limit: "3",
  };
  return (
    <>
      <h1>
        {onboarding
          ? "Set up your workspace · " + (step + 1) + "/6"
          : "Settings"}
      </h1>
      <form
        key={step}
        className="card stack wide"
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = values(e.currentTarget);
          if (fields.timezone) {
            try {
              new Intl.DateTimeFormat("en", { timeZone: fields.timezone });
            } catch {
              return alert("Use an IANA timezone");
            }
          }
          if ((await act({ op: "profile", fields })) && onboarding) {
            if (step === 5) router.push("/dashboard");
            else set(step + 1);
          }
        }}
      >
        {(onboarding ? [steps[step]] : steps).map(([title, ...keys]) => (
          <section key={title} className="stack">
            <h2>{title}</h2>
            {keys.map((k) => (
              <label key={k}>
                {(
                  {
                    rate: "Hourly rate",
                    team: "Team size",
                    day: "Hours per day",
                    limit: "Demo reply limit",
                    photo: "Photo URL",
                    workingHours: "Working hours",
                  } as Record<string, string>
                )[k] || k}
                {k === "currency" ? (
                  <select name={k} defaultValue={w.profile[k] || defaults[k]}>
                    {["INR", "EUR", "GBP", "USD"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    required={["name", "team", "rate", "day", "limit"].includes(
                      k,
                    )}
                    name={k}
                    defaultValue={w.profile[k] ?? defaults[k]}
                  />
                )}
              </label>
            ))}
            {!keys.length && (
              <Link href="/integrations">Optional connector setup ↗</Link>
            )}
          </section>
        ))}
        <Button>{onboarding && step < 5 ? "Continue" : "Save profile"}</Button>
      </form>
      {!onboarding && (
        <div className="card stack wide">
          <h2>Data & usage</h2>
          <p>
            AI requests · {w.profile.requests || 0} / Estimated token budget
            used · {w.profile.tokens || 0}
          </p>
          <div className="actions">
            <button
              onClick={() =>
                download(new Blob([JSON.stringify(w)]), "workspace.json")
              }
            >
              Export data
            </button>
            {w.demo && (
              <button
                onClick={() => {
                  if (confirm("Reset all demo data?")) act({ op: "reset" });
                }}
              >
                Reset demo
              </button>
            )}
            <button
              onClick={() => {
                if (
                  confirm(
                    "Permanently delete your account and all workspace records?",
                  )
                )
                  act({ op: "delete" });
              }}
            >
              Delete account
            </button>
          </div>
        </div>
      )}
    </>
  );
}
export function Operations({ route }: { route: string }) {
  const { w, act } = useWork(),
    [unread, set] = useState(false);
  if (route === "integrations")
    return (
      <>
        <h1>Integrations</h1>
        <div className="card">
          {Object.entries({
            ...w.providers,
            GitHub: false,
            Calendar: false,
          }).map(([key, v]) => (
            <div className="item" key={key}>
              {key}
              <small>
                {v
                  ? "Configured · " +
                    (w.demo ? "disabled in demo" : "unverified")
                  : ["Calendar", "GitHub"].includes(key)
                    ? "Planned"
                    : "Configuration required"}
              </small>
            </div>
          ))}
          {w.demo && (
            <Link href="/inbox">Try the demo connector in Inbox ↗</Link>
          )}
        </div>
        {!w.demo && <Gmail />}
      </>
    );
  return (
    <>
      <h1>{route === "automations" ? "Automations" : "Notifications"}</h1>
      {route === "automations" ? (
        <div className="card stack">
          <h2>Incoming message → ask missing questions</h2>
          <p>
            Demo only. Requires Autopilot in the conversation. Human takeover
            stops new replies. Limit · {w.profile.limit || 3} per thread.
          </p>
          <label>
            <input
              type="checkbox"
              checked={w.profile.auto === "yes"}
              disabled={!w.demo}
              onChange={(e) =>
                act({
                  op: "profile",
                  fields: { auto: e.target.checked ? "yes" : "no" },
                })
              }
            />{" "}
            Enable routine clarifications
          </label>
        </div>
      ) : (
        <div className="actions">
          <button onClick={() => set(!unread)}>
            {unread ? "All" : "Unread"}
          </button>
          <button onClick={() => act({ op: "readAll" })}>Mark all read</button>
        </div>
      )}
      <div className="card">
        {w.events
          .filter((e) => !unread || !e.read)
          .map((e, i) => (
            <Link
              key={i}
              className="item"
              href={"/projects/" + e.pid + "/history"}
            >
              {e.label}
              <small>{date(e.at)}</small>
            </Link>
          ))}
      </div>
    </>
  );
}
function Gmail() {
  const { w } = useWork(),
    [status, set] = useState(""),
    [busy, wait] = useState(false);
  async function request(op: string, fields?: Record<string, string>) {
    wait(true);
    try {
      const result = await api<string | number>(
        { op, ...fields },
        "integrations/gmail",
      );
      if (op === "connect") location.assign(String(result));
      else
        set(
          op === "sync"
            ? result + " messages imported"
            : "Local connection removed",
        );
    } catch (e) {
      set((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        request("sync", values(e.currentTarget));
      }}
    >
      <h3>Gmail · selected thread</h3>
      <div className="actions">
        <button
          disabled={busy}
          type="button"
          onClick={() => request("connect")}
        >
          Connect Gmail
        </button>
        <button
          disabled={busy}
          type="button"
          onClick={() => request("disconnect")}
        >
          Disconnect
        </button>
      </div>
      <label>
        Project
        <select name="pid" required>
          {w.projects.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Gmail API thread ID
        <input name="thread" required pattern="[a-fA-F0-9]{6,40}" />
      </label>
      <small>
        Only select an authorised project conversation. Imported text is
        processed by your configured analysis provider.
      </small>
      <Button disabled={busy}>{busy ? "Working…" : "Sync thread"}</Button>
      <p role="status">{status}</p>
    </form>
  );
}
