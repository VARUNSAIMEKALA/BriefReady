import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, date, download, path, useWork, values } from "@/lib/client";
import { cost, current, money, Project, readiness } from "@/lib/engine";
import { toast } from "sonner";
function useClock() {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
const metrics = [
  "Active projects",
  "Clients",
  "New enquiries",
  "Unread conversations",
  "Pending approvals",
  "Scope changes",
  "Estimated pipeline",
];
function filter(p: Project, i: number, now: number) {
  if (i === 7) return p.archived;
  if (p.archived) return false;
  const inbound = p.messages.filter((m) => !m.out);
  return [
    true,
    true,
    p.unread && inbound.length === 1,
    p.unread,
    p.links.some(
      (l) =>
        l.state === "Pending" && l.version === p.version && l.expires > now,
    ),
    current(p).some((r) => r.change && r.review !== "Accepted"),
    true,
  ][i];
}
export function Overview({ analytics }: { analytics: boolean }) {
  const { w } = useWork(),
    [days, set] = useState(0),
    now = useClock();
  const latest = new Map<string, number>();
  for (const event of w.events)
    latest.set(event.pid, Math.max(event.at, latest.get(event.pid) || 0));
  const active = w.projects.filter(
    (x) =>
      !x.archived &&
      (!days ||
        now - Math.max(latest.get(x.id) || 0, x.history.at(-1)?.at || 0) <
          days * 86400000),
  );
  const pending = active.filter(
    (x) =>
      current(x).some((r) => r.review !== "Accepted") ||
      filter(x, 4, now) ||
      x.unread,
  );
  const hour = +new Date(now).toLocaleString("en-GB", {
    hour: "2-digit",
    timeZone: w.profile.timezone || "Asia/Kolkata",
  });
  const currencies = Array.from(new Set(active.map((x) => x.currency)));
  const pipeline =
    currencies
      .map((unit) =>
        money(
          active
            .filter((x) => x.currency === unit)
            .reduce((s, p) => s + cost(p).total, 0),
          unit,
        ),
      )
      .join(" + ") || money(0, w.profile.currency);
  const period = (
    <select
      aria-label="Activity period"
      value={days}
      onChange={(e) => set(+e.target.value)}
    >
      <option value="0">All time</option>
      <option value="7">Active in 7 days</option>
      <option value="30">Active in 30 days</option>
    </select>
  );
  if (analytics) {
    const messages = active.flatMap((p) => p.messages),
      tasks = active.flatMap((p) => p.tasks),
      changes = active.flatMap((p) => p.req.filter((r) => r.change));
    return (
      <>
        <div className="row spread">
          <h1>Analytics</h1>
          {period}
        </div>
        <div className="columns">
          <div className="card stack">
            <h2>Delivery</h2>
            <p>
              Approved projects ·{" "}
              {
                active.filter((p) =>
                  p.links.some((l) => l.state === "Approved"),
                ).length
              }{" "}
              / {active.length}
            </p>
            <p>
              Tasks completed ·{" "}
              {tasks.filter((t) => t.stage === "Completed").length} /{" "}
              {tasks.length}
            </p>
            <p>Estimated pipeline · {pipeline}</p>
            <p>
              AI requests · {w.profile.requests || 0} {w.profile.usageDay}
            </p>
          </div>
          <div className="card stack">
            <h2>Communication</h2>
            {[
              "Manual",
              "Gmail",
              "WhatsApp",
              "Document",
              "Transcript",
              "Client review",
            ].map((c) => (
              <div className="item" key={c}>
                {c}
                <strong>
                  {messages.filter((m) => m.channel === c).length}
                </strong>
              </div>
            ))}
          </div>
          <div className="card stack">
            <h2>Scope changes</h2>
            {[
              "Pending",
              "Clarify",
              "Accepted",
              "Rejected",
              "Replaced",
              "Future",
              "Negotiate",
            ].map((s) => (
              <p key={s}>
                {s} · {changes.filter((r) => r.review === s).length}
              </p>
            ))}
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="row spread">
        <h1>
          Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"},{" "}
          {w.profile.name || "there"}.
        </h1>
        {period}
      </div>
      <div className="metrics">
        {metrics.map((m, i) => (
          <Link
            className="card"
            key={m}
            href={
              i === 1 ? "/clients" : "/projects?filter=" + i + "&days=" + days
            }
          >
            <small>{m}</small>
            <h2>
              {i === 6
                ? pipeline
                : i === 1
                  ? w.clients.filter((x) => !x.archived).length
                  : active.filter((x) => filter(x, i, now)).length}
            </h2>
          </Link>
        ))}
      </div>
      {!active.length ? (
        <div className="brief stack">
          <h2>Your first brief starts with a request.</h2>
          <div className="row">
            <Link href="/projects/new">Create your first project ↗</Link>
            <Link href="/projects/new?import=1">Import a conversation</Link>
            <Link href="/integrations">Connect an inbox</Link>
          </div>
        </div>
      ) : (
        <div className="brief stack">
          <h2>Daily brief</h2>
          {pending.length
            ? pending.map((x) => (
                <Link
                  href={path(
                    x,
                    x.unread
                      ? "conversations"
                      : filter(x, 4, now)
                        ? "approvals"
                        : "requirements",
                  )}
                  key={x.id}
                >
                  {x.name} ·{" "}
                  {x.unread
                    ? "Read message"
                    : filter(x, 4, now)
                      ? "Awaiting approval"
                      : "Review requirements"}{" "}
                  ↗
                </Link>
              ))
            : "No outstanding reviews."}
        </div>
      )}
      <div className="columns">
        <div className="card">
          <h2>Project readiness</h2>
          {active.map((x) => (
            <Link className="item" href={path(x)} key={x.id}>
              {x.name}
              <small>{readiness(x).percent ?? "—"}%</small>
            </Link>
          ))}
          {!active.length && <small>No active projects</small>}
        </div>
        <div className="card">
          <h2>Recent conversations</h2>
          {!active.some((x) => x.messages.length) && (
            <small>No conversations</small>
          )}
          {active
            .filter((x) => x.messages.length)
            .sort((a, b) => b.messages.at(-1)!.at - a.messages.at(-1)!.at)
            .slice(0, 5)
            .map((x) => (
              <Link key={x.id} className="item" href={"/inbox/" + x.id}>
                {x.client}
                <small className="clip">{x.messages.at(-1)?.text}</small>
              </Link>
            ))}
        </div>
      </div>
      <div className="card">
        <h2>Activity</h2>
        {w.events.slice(0, 6).map((e, i) => (
          <Link
            className="item"
            href={"/projects/" + e.pid + "/history"}
            key={i}
          >
            {e.label}
            <small>{date(e.at, w.profile.timezone)}</small>
          </Link>
        ))}
        {!w.events.length && <small>No recent activity</small>}
      </div>
    </>
  );
}
export function Directory({ clients, id }: { clients: boolean; id?: string }) {
  const { w, act, busy } = useWork(),
    router = useRouter(),
    params = useSearchParams(),
    [term, set] = useState(""),
    [now] = useState(Date.now);
  const i = Number(params.get("filter") || 0),
    days = Number(params.get("days") || 0),
    q = term.toLowerCase();
  const client = w.clients.find((c) => c.id === id);
  if (id && !client) return <p>Client not found</p>;
  const list = w.projects.filter(
    (p) =>
      (client ? p.clientId === id : filter(p, i, now)) &&
      (!days || now - p.history.at(-1)!.at < days * 86400000) &&
      (p.name + p.client).toLowerCase().includes(q),
  );
  return (
    <>
      <div className="row spread">
        <h1>
          {clients
            ? client?.name || "Clients"
            : i === 7
              ? "Archived projects"
              : metrics[i] || "Projects"}
        </h1>
        {!clients && (
          <Link href={i === 7 ? "/projects" : "/projects?filter=7"}>
            {i === 7 ? "Active projects" : "Archived projects"} ↗
          </Link>
        )}
      </div>
      {clients && (
        <form
          className="card stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              fields = values(form);
            const data = await act({
              op: "client",
              name: fields.name,
              id,
              fields,
            });
            if (data && !id) {
              form.reset();
              router.push("/clients/" + data.clients.at(-1)!.id);
            }
          }}
        >
          <div className="columns">
            <label>
              Client name
              <input required name="name" defaultValue={client?.name} />
            </label>
            <label>
              Email
              <input type="email" name="email" defaultValue={client?.email} />
            </label>
            <label>
              Phone · international digits
              <input
                pattern="[0-9]{7,15}"
                name="phone"
                defaultValue={client?.phone}
              />
            </label>
            {client && (
              <label>
                <input
                  type="checkbox"
                  name="archived"
                  value="yes"
                  defaultChecked={client.archived}
                />{" "}
                Archived
              </label>
            )}
          </div>
          <Button disabled={busy}>
            {id ? "Save client" : "Create client"}
          </Button>
          {id && !client?.archived && (
            <Link href={"/projects/new?client=" + id}>
              Create linked project ↗
            </Link>
          )}
        </form>
      )}
      <input
        aria-label="Filter directory"
        placeholder="Find by name"
        onChange={(e) => set(e.target.value)}
      />
      <div className="card">
        {clients && !id ? (
          <>
            {" "}
            {w.clients
              .filter((x) => x.name.toLowerCase().includes(q))
              .map((x) => (
                <Link className="item" key={x.id} href={"/clients/" + x.id}>
                  {x.name}
                  <small>
                    {x.archived
                      ? "Archived"
                      : w.projects.filter((p) => p.clientId === x.id).length +
                        " projects"}
                  </small>
                </Link>
              ))}
            {!w.clients.length && "No clients yet."}
          </>
        ) : (
          <>
            {list.map((x) => (
              <div className="item" key={x.id}>
                <Link
                  href={path(
                    x,
                    i === 5 ? "scope" : i === 4 ? "approvals" : "requirements",
                  )}
                >
                  {x.name}
                  <small>
                    {x.client} · {x.channel}
                  </small>
                </Link>
                <Link href={"/inbox/" + x.id}>Conversation ↗</Link>
                <button onClick={() => act({ op: "archive", pid: x.id })}>
                  {x.archived ? "Unarchive" : "Archive"}
                </button>
              </div>
            ))}
            {!list.length && "No matching projects."}
          </>
        )}
      </div>
    </>
  );
}
export function NewProject() {
  const { act, busy, w } = useWork(),
    router = useRouter(),
    params = useSearchParams(),
    [id, pick] = useState(params.get("client") || ""),
    [analyse, set] = useState(true);
  return (
    <form
      className="stack wide card"
      onSubmit={async (e) => {
        e.preventDefault();
        const fields = values(e.currentTarget);
        const data = await act({
          op: "create",
          id,
          name: fields.name,
          client: w.clients.find((c) => c.id === id)?.name || fields.client,
          text: fields.text || "",
          channel: fields.channel as "Manual",
          fields: { analyse: analyse ? "yes" : "no" },
        });
        if (data) router.push(path(data.projects[0]));
      }}
    >
      <h1>New project</h1>
      <label>
        Project name
        <input name="name" required maxLength={120} />
      </label>
      <label>
        Link client
        <select value={id} onChange={(e) => pick(e.target.value)}>
          <option value="">New client</option>
          {w.clients
            .filter((c) => !c.archived)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </label>
      {!id && (
        <label>
          Client name
          <input name="client" required maxLength={120} />
        </label>
      )}
      <label>
        <input
          type="checkbox"
          checked={analyse}
          onChange={(e) => set(e.target.checked)}
        />{" "}
        Analyse a client request now
      </label>
      <div hidden={!analyse}>
        <label>
          Conversation source
          <select name="channel">
            <option>Manual</option>
            <option>WhatsApp</option>
            <option>Gmail</option>
          </select>
        </label>
        <label>
          Client message
          <textarea
            name="text"
            required={analyse}
            disabled={!analyse}
            maxLength={30000}
          />
        </label>
        <small>
          {w.profile.ai === "on" && (w.providers.Gemini || w.providers.Ollama)
            ? "Your configured AI provider will process this request."
            : "Limited local rules · review every result"}
        </small>
      </div>
      <Button disabled={busy}>
        {busy
          ? "Creating…"
          : analyse
            ? "Create & analyse"
            : "Create empty project"}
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
  ["Communication", "language", "workingHours", "limit", "followHours"],
  ["Integrations"],
];
const settingsTabs = [
  ["All", "/settings", ""],
  ["Profile", "/settings/profile", "profile"],
  ["Workspace", "/settings/workspace", "workspace"],
  ["Preferences", "/settings/preferences", "preferences"],
  ["Security", "/settings/security", "security"],
  ["Usage", "/settings/usage", "usage"],
] as const;
export function Profile({
  onboarding,
  section,
}: {
  onboarding: boolean;
  section?: string;
}) {
  const { w, act } = useWork(),
    [step, set] = useState(0),
    router = useRouter();
  const isOwner = !w.role || w.role === "owner";
  const defaults: Record<string, string> = {
    rate: "1000",
    team: "1",
    day: "8",
    currency: "INR",
    timezone: "Asia/Kolkata",
    language: "English",
    limit: "3",
    followHours: "24",
    weekdays: "12345",
  };
  const visibleSteps = onboarding
    ? [steps[step]]
    : section === "profile"
      ? steps.slice(0, 3)
      : section === "workspace"
        ? steps.slice(3, 5)
        : section === "preferences"
          ? [steps[4]]
          : section === "security" || section === "usage"
            ? []
            : steps;
  const showData =
    !onboarding &&
    (!section || ["preferences", "security", "usage"].includes(section));
  const showTeam =
    !onboarding && (!section || section === "workspace") && !w.local;
  return (
    <>
      <h1>
        {onboarding
          ? "Set up your workspace · " + (step + 1) + "/6"
          : "Settings"}
      </h1>
      {!onboarding && (
        <nav className="tabs row" aria-label="Settings sections">
          {settingsTabs.map(([label, href, key]) => (
            <Link
              key={href}
              href={href}
              className={(section || "") === key ? "selected" : ""}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      {visibleSteps.length > 0 && (
        <form
          key={onboarding ? step : section || "all"}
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
            if (onboarding && step === 5) fields.onboarded = "yes";
            if ((await act({ op: "profile", fields })) && onboarding) {
              if (step === 5) router.push("/dashboard");
              else set(step + 1);
            }
          }}
        >
          {visibleSteps.map(([title, ...keys]) => (
            <section key={title} className="stack">
              <h2>{title}</h2>
              {keys.map((k) => (
                <label key={k}>
                  {(
                    {
                      rate: "Hourly rate",
                      team: "Team size",
                      day: "Hours per day",
                      limit: "Follow-up limit",
                      followHours: "Reminder delay in hours",
                      weekdays:
                        "Working days (0 Sunday to 6 Saturday, e.g. 12345)",
                      photo: "Photo URL",
                      workingHours: "Working hours",
                    } as Record<string, string>
                  )[k] || k}
                  {k === "currency" ? (
                    <select
                      disabled={!isOwner}
                      name={k}
                      defaultValue={w.profile[k] || defaults[k]}
                    >
                      {["INR", "EUR", "GBP", "USD"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      disabled={!isOwner}
                      required={[
                        "name",
                        "team",
                        "rate",
                        "day",
                        "limit",
                      ].includes(k)}
                      pattern={k === "weekdays" ? "[0-6]+" : undefined}
                      type={
                        [
                          "team",
                          "day",
                          "rate",
                          "limit",
                          "followHours",
                        ].includes(k)
                          ? "number"
                          : "text"
                      }
                      min={1}
                      max={
                        (
                          {
                            team: 100,
                            day: 24,
                            rate: 100000,
                            limit: 100,
                            followHours: 720,
                          } as Record<string, number>
                        )[k]
                      }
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
          <Button disabled={!isOwner}>
            {onboarding && step < 5 ? "Continue" : "Save profile"}
          </Button>
          {!isOwner && (
            <small>Only the workspace owner can edit profile settings.</small>
          )}
        </form>
      )}
      {showTeam && (
        <div className="card stack wide">
          <h2>Team access</h2>
          <small>
            Workspace ID · {w.workspaceId} · {w.role}
          </small>
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = values(e.currentTarget);
              await act({ op: "member", text: f.role, id: f.member });
            }}
          >
            <label>
              Supabase user UUID
              <input name="member" required disabled={!isOwner} />
            </label>
            <select aria-label="Role" name="role" disabled={!isOwner}>
              <option>viewer</option>
              <option>member</option>
              <option>admin</option>
              <option>remove</option>
            </select>
            <Button disabled={!isOwner}>Update access</Button>
          </form>
          <button
            onClick={() => {
              const id = prompt(
                "Workspace UUID or blank for personal workspace",
              );
              if (id !== null) {
                sessionStorage.setItem("team", id);
                location.reload();
              }
            }}
          >
            Switch workspace
          </button>
        </div>
      )}
      {showData && (
        <div className="card stack wide">
          <h2>
            {section === "usage"
              ? "Usage"
              : section === "security"
                ? "Security & data"
                : "Data & usage"}
          </h2>
          {(!section || section === "preferences") && (
            <label>
              <input
                type="checkbox"
                disabled={!isOwner}
                checked={w.profile.ai === "on"}
                onChange={(e) =>
                  act({
                    op: "profile",
                    fields: { ai: e.target.checked ? "on" : "off" },
                  })
                }
              />{" "}
              I consent to processing project content and selected client
              messages with configured AI providers (Gemini or Ollama). Gemini
              sends data outside this workspace.
            </label>
          )}
          {(!section || section === "usage") && (
            <>
              <p>
                AI requests · {w.profile.requests || 0} /{" "}
                {w.aiLimits?.requests ?? 30}
              </p>
              <p>
                Estimated token budget used · {w.profile.tokens || 0} /{" "}
                {w.aiLimits?.tokens ?? 100000}
                {w.profile.usageDay ? " · " + w.profile.usageDay : ""}
              </p>
            </>
          )}
          {(!section || section === "security") && (
            <>
              {!w.local && (
                <small>
                  Workspace ID · {w.workspaceId} · {w.role}
                </small>
              )}
              <div className="actions">
                <button
                  onClick={() =>
                    download(new Blob([JSON.stringify(w)]), "workspace.json")
                  }
                >
                  Export data
                </button>
                <button
                  disabled={!isOwner}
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
              {!isOwner && (
                <small>
                  Only the workspace owner can delete the workspace.
                </small>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
export function Operations({ route }: { route: string }) {
  const { w, act } = useWork(),
    now = useClock(),
    [unread, set] = useState(false);
  if (route === "integrations")
    return (
      <>
        <h1>Integrations</h1>
        <div className="card">
          {Object.entries({
            ...w.providers,
          }).map(([key, v]) => (
            <div className="item" key={key}>
              {key}
              <small>
                {v
                  ? "Configured · connection not verified"
                  : "Configuration required"}{" "}
              </small>
            </div>
          ))}
        </div>
        <Gmail />
        <WhatsApp />
        <Jobs />{" "}
      </>
    );
  return (
    <>
      <h1>{route === "automations" ? "Automations" : "Notifications"}</h1>
      {route === "automations" ? (
        <div className="card stack">
          <h2>Incoming message → ask missing questions</h2>
          <p>
            Prepare a follow-up draft for conversations with Assisted follow-up
            enabled. Sending always requires a human. Limit ·{" "}
            {w.profile.limit || 3} per thread.{" "}
          </p>
          <label>
            <input
              type="checkbox"
              disabled={w.role !== "owner"}
              checked={w.profile.auto === "yes"}

              onChange={(e) =>
                act({
                  op: "profile",
                  fields: { auto: e.target.checked ? "yes" : "no" },
                })
              }
            />{" "}
            Enable clarification reminders
          </label>
          {w.profile.auto === "yes" &&
            w.projects
              .filter(
                (p) =>
                  !p.archived && p.followup && p.mode === "Assisted follow-up",
              )
              .map((p) => (
                <Link key={p.id} href={"/inbox/" + p.id}>
                  {p.name} ·{" "}
                  {p.followup!.due <= now
                    ? "Ready for review"
                    : date(p.followup!.due, w.profile.timezone)}
                </Link>
              ))}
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
              <small>{date(e.at, w.profile.timezone)}</small>
            </Link>
          ))}
        {!w.events.some((e) => !unread || !e.read) && (
          <small>No notifications</small>
        )}
      </div>
    </>
  );
}
function Gmail() {
  type Choice = { id: string; title: string };
  const { w } = useWork(),
    cache = useQueryClient(),
    [status, set] = useState("Check connection before importing"),
    [busy, wait] = useState(false),
    [pid, select] = useState(""),
    [messages, options] = useState<Choice[]>([]),
    [thread, choose] = useState(""),
    [threads, list] = useState<Choice[]>([]);
  const p = w.projects.find((x) => x.id === pid && !x.archived);
  const email = w.clients.find(
    (c) => c.id === p?.clientId && !c.archived,
  )?.email;
  const disabled = busy || w.local || !w.providers.Gmail || w.role !== "owner";
  function reset() {
    choose("");
    options([]);
    list([]);
  }
  async function request(op: string, fields: Record<string, unknown> = {}) {
    if (disabled) return;
    wait(true);
    set("Checking…");
    try {
      const data = await api<string | number | Choice[]>(
        { op, ...(p ? { pid } : {}), ...fields },
        "integrations/gmail",
      );
      if (op === "connect") location.assign(String(data));
      else if (Array.isArray(data)) {
        reset();
        if (op === "messages") {
          choose(String(fields.thread));
          options(data);
        } else list(data);
        set(
          data.length
            ? "Review the selection below"
            : "No eligible items found",
        );
      } else {
        if (op !== "status") {
          reset();
          await cache.invalidateQueries({ queryKey: ["workspace"] });
        }
        set(
          op === "sync"
            ? "Selected message imported"
            : op === "disconnect"
              ? "Disconnected"
              : String(data),
        );
      }
    } catch (e) {
      reset();
      set((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="card stack">
      <h2>Gmail</h2>
      <p role="status">
        {w.local
          ? "Requires a configured Supabase account"
          : !w.providers.Gmail
            ? "Configure Gmail OAuth first"
            : status}
      </p>
      <div className="actions">
        {["connect", "status", "disconnect"].map((op) => (
          <button disabled={disabled} key={op} onClick={() => request(op)}>
            {op}
          </button>
        ))}
      </div>
      <label>
        Project
        <select
          disabled={disabled}
          value={pid}
          onChange={(e) => {
            reset();
            select(e.target.value);
            set("Check the project and client before linking.");
          }}
        >
          <option value="">Choose project</option>
          {w.projects
            .filter((x) => !x.archived)
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} · {x.client}
              </option>
            ))}
        </select>
      </label>
      {p && !email && (
        <p>
          Set the active client’s email in <Link href="/clients">Clients</Link>.
        </p>
      )}
      {email && (
        <>
          <small>Client · {email} · Search uses message headers only.</small>
          <Button disabled={disabled} onClick={() => request("threads")}>
            Find client threads
          </Button>
        </>
      )}
      {threads
        .filter((t) => !p?.gmail?.threads.includes(t.id))
        .map((t) => (
          <button
            key={t.id}
            disabled={disabled}
            onClick={() => {
              if (
                confirm(
                  "Link " + t.title + " to " + p?.name + " for " + email + "?",
                )
              )
                request("link", { thread: t.id, confirmed: true });
            }}
          >
            Link · {t.title}
          </button>
        ))}
      {p?.gmail?.threads.map((t) => (
        <div className="actions" key={t}>
          <button
            disabled={disabled}
            onClick={() => request("messages", { thread: t })}
          >
            Review thread · {t}
          </button>
          <button
            disabled={disabled}
            onClick={() => request("unlink", { thread: t })}
          >
            Detach
          </button>
        </div>
      ))}
      {messages.length > 0 && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            request("sync", {
              thread,
              ...values(e.currentTarget),
              confirmed: true,
            });
          }}
        >
          <label>
            Message · UTC
            <select name="message" required>
              <option value="">Choose message</option>
              {messages.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input type="checkbox" required /> I confirm this message belongs to{" "}
            {p?.name} and may be imported.{" "}
            {w.profile.ai === "on" && (w.providers.Gemini || w.providers.Ollama)
              ? "I consent to analysis by the configured AI provider."
              : "Limited local rules apply."}
          </label>
          <Button disabled={disabled}>Import selected message</Button>
        </form>
      )}
      <small>
        Detaching stops new imports and replies. Existing evidence stays in the
        workspace. Account deletion is available in Settings.
      </small>
      {w.events
        .filter((e) => e.label.startsWith("Gmail sync"))
        .slice(0, 5)
        .map((e, i) => (
          <small key={i}>
            {date(e.at, w.profile.timezone)} · {e.label}
          </small>
        ))}
    </div>
  );
}
function Jobs() {
  const { w } = useWork(),
    [jobs, set] = useState<
      {
        id: string;
        provider: string;
        status: string;
        attempts: number;
        last_error: string;
      }[]
    >([]);
  async function refresh(retry?: string) {
    try {
      set(await api({ retry }, "jobs"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <div className="card stack">
      <h2>Background processing</h2>
      <Button disabled={w.local} onClick={() => refresh()}>
        Refresh queue
      </Button>
      {jobs.map((j) => (
        <div className="item" key={j.id}>
          {j.provider} · {j.status} · {j.attempts}/3 attempts {j.last_error}
          {j.status === "failed" && (
            <button onClick={() => refresh(j.id)}>Retry</button>
          )}
        </div>
      ))}
    </div>
  );
}
function WhatsApp() {
  const { w } = useWork(),
    [status, set] = useState("Authorised routes require administrator setup."),
    [routes, show] = useState<{ project_id: string; sender: string }[]>([]),
    [busy, wait] = useState(false);
  async function verify(disconnect?: string) {
    wait(true);
    try {
      const data = await api<typeof routes>(
        { disconnect },
        "integrations/whatsapp",
      );
      show(data);
      set(
        disconnect
          ? "Route disconnected"
          : data.length
            ? "Connected · provider verified"
            : "Provider verified · no sender routes",
      );
    } catch (e) {
      set((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="card stack">
      <h2>WhatsApp Business</h2>
      <p role="status">{status}</p>
      <p>
        Map authorised senders to projects before importing. Reviewed text
        replies are available for 24 hours from the latest client message.
      </p>
      <Button
        disabled={
          busy || w.local || w.role !== "owner" || !w.providers.WhatsApp
        }
        onClick={() => verify()}
      >
        Verify WhatsApp connection
      </Button>
      {routes.map((r) => (
        <div key={r.sender} className="row">
          {w.projects.find((p) => p.id === r.project_id)?.name} · {r.sender}
          <button
            disabled={busy}
            onClick={() => {
              if (confirm("Stop routing this sender to the project?"))
                verify(r.sender);
            }}
          >
            Disconnect sender
          </button>
        </div>
      ))}
    </div>
  );
}
