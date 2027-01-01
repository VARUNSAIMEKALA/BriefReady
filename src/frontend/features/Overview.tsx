import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  Clock,
  FileText,
  Folder,
  GitBranch,
  Mail,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Stamp,
  Stars,
  Wallet,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import {
  api,
  date,
  download,
  path,
  useWork,
  values,
} from "@/frontend/lib/client";
import {
  cost,
  current,
  humanLabel,
  money,
  openQuestions,
  Project,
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
  const riskItems = list.flatMap((x) =>
    current(x)
      .filter(
        (r) =>
          ["Ambiguous", "Conflicting"].includes(r.status) ||
          (r.change && r.review !== "Accepted"),
      )
      .map((r) => ({ project: x, req: r })),
  );
  const draftedDocs = list.filter((x) => Boolean(x.doc));
  const events = w.events.filter((e) => list.some((proj) => proj.id === e.pid));
  const projectName = (pid: string) =>
    w.projects.find((proj) => proj.id === pid)?.name || "Project";
  const allReqs = list.flatMap((x) => current(x));
  const totalMessages = list.reduce((s, x) => s + x.messages.length, 0);
  const channelCounts = [
    "Gmail",
    "WhatsApp",
    "Manual",
    "Document",
    "Transcript",
  ].map((c) => ({
    channel: c,
    count: list.flatMap((x) => x.messages).filter((m) => m.channel === c).length,
  }));
  const reqStatusCounts = [
    "Confirmed",
    "Excluded",
    "Ambiguous",
    "Pending",
  ].map((status) => ({
    status,
    count:
      status === "Pending"
        ? allReqs.filter((r) => r.review === "Pending").length
        : allReqs.filter((r) => r.status === status).length,
  }));
  const approvedCount = list.filter((x) =>
    x.links.some((a) => a.state === "Approved"),
  ).length;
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
          <small>
            {analytics
              ? "Pipeline value, communication channels, readiness, and approval metrics."
              : "Here is what needs your attention today."}
          </small>
        </div>
        <select
          id="activity-period"
          name="activityPeriod"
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
          <h2>Start your first brief</h2>
          <p>
            Your workspace is clean and ready. Create a project or paste a
            client message to extract requirements.
          </p>
          <div className="row">
            <Button asChild>
              <Link href="/projects/new">Create your first project ↗</Link>
            </Button>
            <Link href="/demo">Explore demo workspace</Link>
          </div>
        </div>
      ) : (
        <>
          {!analytics && (
            <div className="quickActions" aria-label="Quick actions">
              <Link href="/projects/new">
                <Plus size={15} aria-hidden="true" /> New project
              </Link>
              <Link href="/inbox">
                <Mail size={15} aria-hidden="true" /> Open inbox
              </Link>
              <Link href="/simulator">
                <SlidersHorizontal size={15} aria-hidden="true" /> Project
                simulator
              </Link>
              <Link href="/documents">
                <FileText size={15} aria-hidden="true" /> Documents
              </Link>
            </div>
          )}
          {w.demo && !analytics && (() => {
            const sample =
              list.find((x) => x.name.includes("Juniper")) || list[0];
            if (!sample) return null;
            return (
              <div className="demoGuide" aria-label="Demo walkthrough">
                <strong>60-second demo · {sample.name}</strong>
                <Link href={path(sample)}>
                  <span className="stepNum">1</span> Inspect evidence
                </Link>
                <Link href={"/inbox/" + sample.id}>
                  <span className="stepNum">2</span> Simulate client reply
                </Link>
                <Link href={"/simulator/" + sample.id}>
                  <span className="stepNum">3</span> Estimate scope change
                </Link>
                <Link href={path(sample, "approvals")}>
                  <span className="stepNum">4</span> Share & approve
                </Link>
              </div>
            );
          })()}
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
                        list.reduce((s, proj) => s + cost(proj).total, 0),
                        w.profile.currency,
                      )
                    : list.filter((x) => filter(x, i)).length}
                </h2>
              </Link>
            ))}
          </div>
          {analytics ? (
            <div className="columns">
              <div className="card stack">
                <h2>Communication channels</h2>
                <small>{totalMessages} total messages across {list.length} projects</small>
                {channelCounts.map(({ channel, count }) => (
                  <div className="metricBarRow" key={channel}>
                    <div className="row spread">
                      <span>{channel}</span>
                      <strong>{count}</strong>
                    </div>
                    <div className="metricBarTrack">
                      <div
                        className="metricBarFill"
                        style={{
                          width: totalMessages
                            ? Math.round((count / totalMessages) * 100) + "%"
                            : "0%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="card stack">
                <h2>Requirement breakdown</h2>
                <small>{allReqs.length} tracked requirements</small>
                {reqStatusCounts.map(({ status, count }) => (
                  <div className="metricBarRow" key={status}>
                    <div className="row spread">
                      <span>{status}</span>
                      <strong>{count}</strong>
                    </div>
                    <div className="metricBarTrack">
                      <div
                        className="metricBarFill"
                        style={{
                          width: allReqs.length
                            ? Math.round((count / allReqs.length) * 100) + "%"
                            : "0%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="card stack">
                <div className="cardHead">
                  <h2>Readiness by project</h2>
                  <Link href="/projects">All ↗</Link>
                </div>
                {list.map((x) => {
                  const pct = readiness(x).percent ?? 0;
                  return (
                    <Link className="item" href={path(x)} key={x.id}>
                      <div>
                        {x.name}
                        <small>{x.client}</small>
                      </div>
                      <span>
                        {readiness(x).percent ?? "—"}%{" "}
                        <progress value={pct} max="100" />
                      </span>
                    </Link>
                  );
                })}
              </div>
              <div className="card stack">
                <h2>Approvals & AI usage</h2>
                <div className="item">
                  <span>Approved projects</span>
                  <strong>
                    {approvedCount} / {list.length}
                  </strong>
                </div>
                <div className="item">
                  <span>Drafted documents</span>
                  <strong>
                    {draftedDocs.length} / {list.length}
                  </strong>
                </div>
                <div className="item">
                  <span>Estimated pipeline</span>
                  <strong>
                    {money(
                      list.reduce((s, proj) => s + cost(proj).total, 0),
                      w.profile.currency,
                    )}
                  </strong>
                </div>
                <div className="item">
                  <span>AI requests today</span>
                  <strong>
                    {w.demo
                      ? "Local rules (0 API quota)"
                      : Number(w.profile.requests || 0).toLocaleString("en-US") +
                        (w.aiLimits
                          ? " / " + w.aiLimits.requests.toLocaleString("en-US")
                          : "")}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <>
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
              <div className="columns">
                <div className="card">
                  <div className="cardHead">
                    <h2>Project readiness</h2>
                    <Link href="/projects">View all ↗</Link>
                  </div>
                  {list.map((x) => (
                    <Link className="item" href={path(x)} key={x.id}>
                      <div>
                        {x.name}
                        <small>
                          {x.client} · {openQuestions(x).length} open questions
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
                  <h2>Risk alerts</h2>
                  {riskItems.length ? (
                    riskItems.slice(0, 5).map(({ project, req }) => (
                      <Link
                        key={req.id}
                        className="item"
                        href={path(project, req.change ? "scope" : "requirements")}
                      >
                        <div>
                          <span className="row" style={{ gap: 6 }}>
                            <AlertTriangle size={14} aria-hidden="true" />
                            {req.title}
                          </span>
                          <small>
                            {project.name} ·{" "}
                            {req.change ? "Pending scope change" : req.status}
                          </small>
                        </div>
                        <span className="badge">{req.review}</span>
                      </Link>
                    ))
                  ) : (
                    <p className="emptyNote">
                      No ambiguous items or pending scope changes in this period.
                    </p>
                  )}
                </div>
                <div className="card">
                  <h2>Recent conversations</h2>
                  {list
                    .slice()
                    .sort(
                      (a, b) =>
                        (b.messages.at(-1)?.at || 0) -
                        (a.messages.at(-1)?.at || 0),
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
                  {events.length ? (
                    events.slice(0, 5).map((e, i) => (
                      <Link
                        key={i}
                        className="item"
                        href={"/projects/" + e.pid + "/history"}
                      >
                        <div>
                          {e.label}
                          <small>{projectName(e.pid)}</small>
                        </div>
                        <small style={{ whiteSpace: "nowrap" }}>
                          {date(e.at)}
                        </small>
                      </Link>
                    ))
                  ) : (
                    <p className="emptyNote">No recent activity recorded yet.</p>
                  )}
                </div>
                <div className="card">
                  <div className="cardHead">
                    <h2>Upcoming deadlines</h2>
                    <CalendarClock size={17} aria-hidden="true" />
                  </div>
                  {list.length ? (
                    list.map((x) => (
                      <Link key={x.id} className="item" href={path(x)}>
                        <span>{x.name}</span>
                        <small style={{ whiteSpace: "nowrap" }}>
                          {current(x).find((r) => r.key === "deadline")?.title ||
                            "Date pending"}
                        </small>
                      </Link>
                    ))
                  ) : (
                    <p className="emptyNote">No projects in this period.</p>
                  )}
                </div>
                <div className="card">
                  <div className="cardHead">
                    <h2>Recently generated documents</h2>
                    <FileText size={17} aria-hidden="true" />
                  </div>
                  {draftedDocs.length ? (
                    draftedDocs.slice(0, 5).map((x) => (
                      <Link
                        key={x.id}
                        className="item"
                        href={path(x, "documents")}
                      >
                        <span>{x.name}</span>
                        <small style={{ whiteSpace: "nowrap" }}>
                          {x.kind} · v{x.version}
                        </small>
                      </Link>
                    ))
                  ) : (
                    <p className="emptyNote">
                      No document drafts generated yet. Open any project to create
                      a brief.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}

export function Directory({ clients, id }: { clients: boolean; id?: string }) {
  const { w, act } = useWork(),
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
  const clientTotals = new Map<string, { count: number; total: number }>();
  if (clients) {
    for (const proj of w.projects) {
      const prev = clientTotals.get(proj.client) || { count: 0, total: 0 };
      clientTotals.set(proj.client, {
        count: prev.count + 1,
        total: prev.total + cost(proj).total,
      });
    }
  }
  return (
    <>
      <h1>
        {clients ? "Clients" : params.has("filter") ? metrics[f] : "Projects"}
      </h1>
      <input
        id="directory-filter"
        name="directoryFilter"
        placeholder="Find a client or project"
        aria-label="Filter"
        onChange={(e) => set(e.target.value)}
      />
      <div className="card">
        {list.map((x) => {
          const stats = clientTotals.get(x.client);
          return (
            <div className="item stack" style={{ alignItems: "stretch" }} key={x.id}>
              <div className="dirRow">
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
                    {clients && stats
                      ? " · " +
                        stats.count +
                        " project" +
                        (stats.count === 1 ? "" : "s") +
                        " · " +
                        money(stats.total, w.profile.currency)
                      : ""}
                    {x.clientEmail ? " · " + x.clientEmail : ""}
                    {x.clientPhone ? " · +" + x.clientPhone : ""}
                  </small>
                </Link>
                <Link className="dirAction" href={"/inbox/" + x.id}>
                  Conversation ↗
                </Link>
              </div>
              {clients && (
                <details style={{ padding: "8px 0 0", border: 0 }}>
                  <summary
                    style={{
                      fontWeight: 500,
                      fontSize: 13,
                      whiteSpace: "nowrap",
                      width: "fit-content",
                    }}
                  >
                    Contact details
                  </summary>
                  <form
                    className="row"
                    style={{ marginTop: 8, alignItems: "end" }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const fields = values(e.currentTarget);
                      void act({ op: "clientContact", pid: x.id, fields });
                    }}
                  >
                    <label style={{ flex: 1, minWidth: 180 }}>
                      Email
                      <input
                        name="email"
                        type="email"
                        autoComplete="email"
                        defaultValue={x.clientEmail || ""}
                        placeholder="client@example.com"
                      />
                    </label>
                    <label style={{ flex: 1, minWidth: 160 }}>
                      Phone (digits only)
                      <input
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        pattern="[0-9]{7,15}"
                        defaultValue={x.clientPhone || ""}
                        placeholder="919876543210"
                      />
                    </label>
                    <Button secondary type="submit">
                      Save contact
                    </Button>
                  </form>
                </details>
              )}
            </div>
          );
        })}
        {!list.length && <p className="emptyNote">No matches</p>}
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
  ["profile", "Personal details", "name", "role", "photo"],
  ["workspace", "Business", "organisation", "experience", "skills", "technologies"],
  [
    "preferences",
    "Pricing & availability",
    "rate",
    "day",
    "team",
    "currency",
    "timezone",
    "weekdays",
    "language",
    "workingHours",
    "limit",
  ],
] as const;

const settingsTabs = [
  ["all", "All", "/settings"],
  ["profile", "Profile", "/settings/profile"],
  ["workspace", "Workspace", "/settings/workspace"],
  ["preferences", "Preferences", "/settings/preferences"],
  ["security", "Security", "/settings/security"],
  ["usage", "Usage", "/settings/usage"],
] as const;

const fieldLabels: Record<string, string> = {
  rate: "Hourly rate",
  team: "Team size",
  day: "Hours per day",
  limit: "Demo reply limit",
  photo: "Photo URL",
  workingHours: "Working hours",
  weekdays: "Working weekdays (0=Sun to 6=Sat)",
};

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
  const activeTab = section || "all";
  const onboardingSteps = [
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
  const defaults: Record<string, string> = {
    rate: "1000",
    team: "1",
    day: "8",
    currency: "INR",
    timezone: "Asia/Kolkata",
    language: "English",
    limit: "3",
  };
  const visibleSections = onboarding
    ? [onboardingSteps[step]]
    : activeTab === "all"
      ? steps.map(([, title, ...keys]) => [title, ...keys])
      : steps
          .filter(([key]) => key === activeTab)
          .map(([, title, ...keys]) => [title, ...keys]);
  const showSecurity = !onboarding && ["all", "security"].includes(activeTab);
  const showUsage = !onboarding && ["all", "usage"].includes(activeTab);
  const showThemeToggle =
    !onboarding && ["all", "preferences"].includes(activeTab);
  const dark = w.profile.dark === "yes";
  return (
    <>
      <h1>
        {onboarding
          ? "Set up your workspace · " + (step + 1) + "/6"
          : "Settings"}
      </h1>
      {!onboarding && (
        <nav className="tabs row" aria-label="Settings sections">
          {settingsTabs.map(([key, label, href]) => (
            <Link
              key={key}
              href={href}
              className={activeTab === key ? "selected" : ""}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      {visibleSections.length > 0 && (
        <form
          key={onboarding ? step : activeTab}
          className="card stack wide"
          onSubmit={async (e) => {
            e.preventDefault();
            const fields = values(e.currentTarget);
            if (fields.timezone) {
              try {
                new Intl.DateTimeFormat("en", { timeZone: fields.timezone });
              } catch {
                toast.error("Use a valid IANA timezone (e.g. Asia/Kolkata).");
                return;
              }
            }
            if ((await act({ op: "profile", fields })) && onboarding) {
              if (step === 5) router.push("/dashboard");
              else set(step + 1);
            }
          }}
        >
          {visibleSections.map(([title, ...keys]) => (
            <section key={title} className="stack">
              <h2>{title}</h2>
              {keys.map((k) => (
                <label key={k}>
                  {fieldLabels[k] || humanLabel(k)}
                  {k === "currency" ? (
                    <select name={k} defaultValue={w.profile[k] || defaults[k]}>
                      {["INR", "EUR", "GBP", "USD"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={
                        k === "photo"
                          ? "url"
                          : ["rate", "team", "day", "limit"].includes(k)
                            ? "number"
                            : "text"
                      }
                      min={
                        ["rate", "team", "day", "limit"].includes(k)
                          ? 1
                          : undefined
                      }
                      pattern={k === "weekdays" ? "[0-6]+" : undefined}
                      placeholder={
                        k === "photo"
                          ? "https://example.com/photo.jpg"
                          : k === "weekdays"
                            ? "12345"
                            : undefined
                      }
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
          {showThemeToggle && (
            <div className="row spread">
              <span>Appearance</span>
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  const next = dark ? "no" : "yes";
                  try {
                    localStorage.setItem("br-pref-dark", next);
                  } catch {
                    // Ignore storage restrictions.
                  }
                  void act({ op: "profile", fields: { dark: next } });
                }}
              >
                {dark ? "Switch to light mode" : "Switch to dark mode"}
              </button>
            </div>
          )}
          <Button>
            {onboarding && step < 5 ? "Continue" : "Save profile"}
          </Button>
        </form>
      )}
      {showUsage && (
        <div className="card stack wide">
          <h2>AI usage & limits</h2>
          <p>
            AI requests today ·{" "}
            <strong>
              {Number(w.profile.requests || 0).toLocaleString("en-US")}
            </strong>
            {w.aiLimits
              ? " / " + w.aiLimits.requests.toLocaleString("en-US")
              : ""}
          </p>
          <p>
            Estimated token budget used ·{" "}
            <strong>
              {Number(w.profile.tokens || 0).toLocaleString("en-US")}
            </strong>
            {w.aiLimits
              ? " / " + w.aiLimits.tokens.toLocaleString("en-US")
              : ""}
          </p>
          <small>
            Configured providers:{" "}
            {Object.entries(w.providers)
              .filter(([, v]) => v)
              .map(([k]) => k)
              .join(", ") || "Local rules only"}
          </small>
        </div>
      )}
      {showSecurity && (
        <div className="card stack wide">
          <h2>Security & data</h2>
          <p>
            Sign-in method ·{" "}
            <strong>
              {w.demo
                ? "Demo session"
                : w.authProvider === "google"
                  ? "Google OAuth"
                  : "Email & password"}
            </strong>
            {w.userEmail ? " (" + w.userEmail + ")" : ""}
          </p>
          <div className="actions">
            <button
              type="button"
              onClick={() =>
                download(
                  new Blob([JSON.stringify(w, null, 2)], {
                    type: "application/json",
                  }),
                  "workspace.json",
                )
              }
            >
              Export data
            </button>
            {w.demo && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("Reset all demo data?"))
                    void act({ op: "reset" });
                }}
              >
                Reset demo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const msg = w.demo
                  ? "End your demo session and clear local sample data?"
                  : "Permanently delete your account and all workspace records?";
                if (confirm(msg)) void act({ op: "delete" });
              }}
            >
              {w.demo ? "End demo session" : "Delete account"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function GmailStatusBanner() {
  const params = useSearchParams();
  const gmail = params.get("gmail");
  if (!gmail) return null;
  return (
    <p
      className={gmail === "connected" ? "statusBanner ok" : "authAlert"}
      role="status"
    >
      {gmail === "connected"
        ? "Gmail connected successfully. Search for a client thread or paste a thread ID to sync."
        : "Gmail authorization was denied or expired. You can reconnect anytime."}
    </p>
  );
}

type JobRow = {
  id: string;
  status: string;
  last_error: string | null;
  attempts: number;
  provider: string;
  created_at: string;
};

function JobsQueue() {
  const { w } = useWork();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function refresh(retry?: string) {
    setLoading(true);
    setNote("");
    try {
      const data = await api<JobRow[]>(retry ? { retry } : {}, "jobs");
      setJobs(data);
      if (retry) toast.success("Job requeued");
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (w.demo) return;
    let active = true;
    api<JobRow[]>({}, "jobs")
      .then((data) => {
        if (active) setJobs(data);
      })
      .catch((e) => {
        if (active) setNote((e as Error).message);
      });
    return () => {
      active = false;
    };
  }, [w.demo]);

  return (
    <div className="card stack">
      <div className="row spread">
        <h3>Background processing queue</h3>
        {!w.demo && (
          <button
            type="button"
            className="btn secondary"
            disabled={loading}
            onClick={() => void refresh()}
          >
            <RefreshCw size={14} aria-hidden="true" />{" "}
            {loading ? "Loading…" : "Refresh"}
          </button>
        )}
      </div>
      {w.demo ? (
        <small>
          Background webhook workers run on a signed-in Supabase workspace.
        </small>
      ) : note ? (
        <p role="alert">{note}</p>
      ) : !jobs.length ? (
        <small>No queued or historical background jobs yet.</small>
      ) : (
        jobs.map((job) => (
          <div className="item" key={job.id}>
            <div>
              <strong>
                {job.provider || "worker"} · {job.status}
              </strong>
              <small>
                Attempts: {job.attempts} · {new Date(job.created_at).toLocaleString("en-IN")}
                {job.last_error ? " · " + job.last_error : ""}
              </small>
            </div>
            {job.status === "failed" && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void refresh(job.id)}
              >
                Retry
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}

export function Operations({ route }: { route: string }) {
  const { w, act } = useWork(),
    [unread, set] = useState(false);
  if (route === "integrations")
    return (
      <>
        <h1>Integrations</h1>
        <Suspense fallback={null}>
          <GmailStatusBanner />
        </Suspense>
        <div className="card">
          {Object.entries({
            ...w.providers,
            GitHub: false,
            Calendar: false,
          }).map(([key, v]) => (
            <div className="item" key={key}>
              {key}
              <small>
                {["Calendar", "GitHub"].includes(key)
                  ? "Planned"
                  : w.demo
                    ? ["Gmail", "WhatsApp"].includes(key)
                      ? "Demo simulator available in Inbox"
                      : key === "Gemini"
                        ? "Local rules active in demo"
                        : "Available on signed-in workspaces"
                    : v
                      ? "Configured · ready to verify"
                      : "Configuration required"}
              </small>
            </div>
          ))}
          {w.demo && (
            <Link href="/inbox">Try the demo connector in Inbox ↗</Link>
          )}
        </div>
        <div className="card stack">
          <h3>WhatsApp Business</h3>
          <p>
            Status:{" "}
            <strong>
              {w.demo
                ? "Demo simulator ready"
                : w.providers.WhatsApp
                  ? "Configured · webhook signature verified"
                  : "Configuration required"}
            </strong>
          </p>
          <small>
            {w.demo
              ? "Try incoming WhatsApp messages and simulated replies safely inside the Inbox without connecting a phone number."
              : "Requires Meta WhatsApp Business API credentials (WHATSAPP_ACCESS_TOKEN, META_APP_SECRET, WHATSAPP_PHONE_NUMBER_ID) and a verified HTTPS webhook endpoint. Free-form replies are restricted to Meta’s 24-hour customer window; approved templates are required afterwards."}
          </small>
        </div>
        {!w.demo && <Gmail />}
        {!w.demo && <JobsQueue />}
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
        {w.events.filter((e) => !unread || !e.read).length ? (
          w.events
            .filter((e) => !unread || !e.read)
            .map((e, i) => (
              <Link
                key={i}
                className="item"
                href={"/projects/" + e.pid + "/history"}
              >
                <div>
                  {e.label}
                  <small>
                    {w.projects.find((proj) => proj.id === e.pid)?.name ||
                      "Project"}
                  </small>
                </div>
                <small style={{ whiteSpace: "nowrap" }}>{date(e.at)}</small>
              </Link>
            ))
        ) : (
          <p className="emptyNote">
            {unread ? "No unread notifications." : "No notifications yet."}
          </p>
        )}
      </div>
    </>
  );
}

function Gmail() {
  const { w } = useWork(),
    [status, set] = useState(""),
    [senderEmail, setSenderEmail] = useState(""),
    [threadId, setThreadId] = useState(""),
    [threads, setThreads] = useState<{ id: string; title: string }[]>([]),
    [busy, wait] = useState(false);

  async function request(op: string, fields?: Record<string, string>) {
    wait(true);
    set("");
    try {
      const result = await api<
        string | number | boolean | { id: string; title: string }[]
      >({ op, ...fields }, "integrations/gmail");
      if (op === "connect") location.assign(String(result));
      else if (op === "status") set("Status: " + String(result));
      else if (op === "threads") {
        const list = Array.isArray(result) ? result : [];
        setThreads(list);
        set(list.length + " matching thread" + (list.length === 1 ? "" : "s"));
      } else if (op === "sync") set(String(result) + " messages imported");
      else {
        setThreads([]);
        set("Local connection removed");
      }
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
        void request("sync", {
          ...values(e.currentTarget),
          thread: threadId,
        });
      }}
    >
      <h3>Gmail · selected thread</h3>
      <div className="actions">
        <button
          disabled={busy}
          type="button"
          onClick={() => void request("connect")}
        >
          Connect Gmail
        </button>
        <button
          disabled={busy}
          type="button"
          onClick={() => void request("status")}
        >
          Check status
        </button>
        <button
          disabled={busy}
          type="button"
          onClick={() => void request("disconnect")}
        >
          Disconnect
        </button>
      </div>
      <div className="row" style={{ alignItems: "end" }}>
        <label style={{ flex: 1, minWidth: 220 }}>
          Find threads by sender email
          <input
            type="email"
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            placeholder="client@example.com"
          />
        </label>
        <button
          type="button"
          className="btn secondary"
          disabled={busy || !senderEmail.trim()}
          onClick={() =>
            void request("threads", { email: senderEmail.trim() })
          }
        >
          Search threads
        </button>
      </div>
      {threads.length > 0 && (
        <div className="stack">
          <small>Select a conversation to populate its Thread ID:</small>
          {threads.map((t) => (
            <button
              key={t.id}
              type="button"
              className={threadId === t.id ? "item chosen" : "item"}
              onClick={() => setThreadId(t.id)}
            >
              <span className="clip">{t.title}</span>
              <small>{t.id}</small>
            </button>
          ))}
        </div>
      )}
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
        <input
          name="thread"
          required
          value={threadId}
          onChange={(e) => setThreadId(e.target.value)}
          pattern="[a-fA-F0-9]{6,40}"
        />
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
