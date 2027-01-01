import { useEffect, useState } from "react";
import { Pause, Play, Trash2 } from "lucide-react";
import { useWork, path, date } from "@/frontend/lib/client";
import {
  cost,
  estimate,
  current,
  humanLabel,
  included,
  dependencies,
  money,
  openQuestions,
  readiness,
  prompts,
  Pricing,
} from "@/shared/engine";
import { Button } from "@/frontend/components/ui/button";
import Link from "next/link";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from "recharts";
import { ReactFlow, Controls, Background, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

function Graph() {
  const { p } = useWork(),
    [term, set] = useState(""),
    [selected, pick] = useState("");
  const items = current(p).filter(
    (r) =>
      r.status !== "Excluded" &&
      r.title.toLowerCase().includes(term.toLowerCase()),
  );
  const active =
    items.find((r) => selected.startsWith(r.id)) ??
    items.find((r) => dependencies(r).length) ??
    items[0];
  const related = active ? dependencies(active) : [];
  const nodes = active
    ? [active.title, ...related].map((label, i) => ({
        id: active.id + ":" + i,
        position: {
          x: i ? 300 : 0,
          y: i ? (i - 1) * 78 : Math.max(0, related.length - 1) * 39,
        },
        data: { label },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        style: {
          background: "var(--paper)",
          color: "var(--ink)",
          borderColor: "var(--accent)",
          width: 185,
          fontSize: 14,
        },
      }))
    : [];
  const edges = active
    ? related.map((_, i) => ({
        id: active.id + i,
        source: active.id + ":0",
        target: active.id + ":" + (i + 1),
      }))
    : [];
  const r = active;
  return (
    <div className="card stack">
      <h2>Suggested dependencies</h2>
      <small>
        Choose a requirement below to inspect its prerequisites. These
        suggestions need confirmation.
      </small>
      <input
        aria-label="Filter graph"
        placeholder="Find requirement"
        onChange={(e) => set(e.target.value)}
      />
      <div style={{ height: 400 }}>
        <ReactFlow
          key={active?.id}
          defaultNodes={nodes}
          defaultEdges={edges}
          onNodeClick={(_, node) => pick(node.id)}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
      {r && (
        <div className="evidence stack" style={{ gap: 6 }}>
          <blockquote>
            {r.title} · “{r.quote}”
          </blockquote>
          <small>
            {related.length
              ? related.length +
                " prerequisite" +
                (related.length === 1 ? "" : "s") +
                ". If removed, review these prerequisites: " +
                related.join(", ") +
                "."
              : "No suggested prerequisites for this requirement."}
          </small>
        </div>
      )}
      {items.map((item) => (
        <button
          className={active === item ? "item chosen" : "item"}
          key={item.id}
          onClick={() => pick(item.id)}
        >
          {item.title}
          <small>
            {dependencies(item).join(", ") || "No suggestions"}
          </small>
        </button>
      ))}
    </div>
  );
}

function History() {
  const { p, w, act } = useWork(),
    [index, set] = useState(Math.max(0, p.history.length - 1)),
    [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || p.history.length <= 1) return;
    const id = setInterval(() => {
      set((prev) => {
        if (prev >= p.history.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1400);
    return () => clearInterval(id);
  }, [playing, p.history.length]);

  if (!p.history.length) {
    return (
      <div className="card stack">
        <h2>Project replay</h2>
        <p className="emptyNote">No version history recorded yet.</p>
      </div>
    );
  }
  const safeIndex = Math.min(index, p.history.length - 1);
  const a = p.history[safeIndex],
    prev = p.history[safeIndex - 1];
  const prevMap = new Map((prev?.req || []).map((r) => [r.id, r]));
  const currMap = new Map(a.req.map((r) => [r.id, r]));
  const added = prev ? a.req.filter((r) => !prevMap.has(r.id)) : [];
  const removed = prev ? prev.req.filter((r) => !currMap.has(r.id)) : [];
  const changed = prev
    ? a.req.filter((r) => {
        const old = prevMap.get(r.id);
        return (
          old &&
          (old.review !== r.review ||
            old.status !== r.status ||
            old.hours !== r.hours ||
            old.title !== r.title)
        );
      })
    : [];

  return (
    <div className="card stack">
      <div className="row spread">
        <h2>Project replay · v{a.version}</h2>
        {p.history.length > 1 && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              if (!playing && safeIndex >= p.history.length - 1) set(0);
              setPlaying((v) => !v);
            }}
          >
            {playing ? (
              <>
                <Pause size={15} aria-hidden="true" /> Pause
              </>
            ) : (
              <>
                <Play size={15} aria-hidden="true" /> Play replay
              </>
            )}
          </button>
        )}
      </div>
      <input
        aria-label="Version"
        type="range"
        min={0}
        max={p.history.length - 1}
        value={safeIndex}
        onChange={(e) => {
          setPlaying(false);
          set(+e.target.value);
        }}
      />
      <p>
        {date(a.at)} · {a.label}
      </p>
      <h3>
        {prev && money(cost(prev).total, w.profile.currency) + " → "}
        {money(cost(a).total, w.profile.currency)}
      </h3>
      {prev && (added.length > 0 || changed.length > 0 || removed.length > 0) && (
        <div className="evidence stack" style={{ gap: 6 }}>
          <strong>Changes vs v{prev.version}</strong>
          {added.length > 0 && (
            <small>
              Added: {added.map((r) => r.title).join(", ")}
            </small>
          )}
          {changed.length > 0 && (
            <small>
              Updated:{" "}
              {changed
                .map((r) => r.title + " (" + r.status + " · " + r.review + ")")
                .join(", ")}
            </small>
          )}
          {removed.length > 0 && (
            <small>
              Removed: {removed.map((r) => r.title).join(", ")}
            </small>
          )}
        </div>
      )}
      {a.req.map((r) => (
        <details key={r.id}>
          <summary>
            {r.title} · {r.review}
          </summary>
          {r.quote}
        </details>
      ))}
      <article className="sheet">{a.doc}</article>
      <Button onClick={() => act({ op: "restore", id: String(a.version) })}>
        Restore as new draft
      </Button>
      <h3>Activity log</h3>
      {w.events
        .filter((e) => e.pid === p.id)
        .map((e, i) => (
          <small key={i}>
            {date(e.at)} · {e.label}
          </small>
        ))}
    </div>
  );
}

const sliderRanges: Partial<Record<keyof Pricing, [number, number]>> = {
  team: [1, 12],
  day: [1, 16],
  buffer: [0, 50],
};

function PricingView({ simulation }: { simulation: boolean }) {
  const { p, w, act } = useWork(),
    [pricing, set] = useState(p.pricing),
    [selected, toggle] = useState(included(p).map((r) => r.id)),
    [budget, change] = useState(50000),
    [target, limit] = useState(30),
    [scenarioName, setScenarioName] = useState("");
  const rows = current(p).filter((r) => r.status !== "Excluded"),
    hours = rows
      .filter((r) => selected.includes(r.id))
      .reduce((s, r) => s + r.hours, 0);
  const c = estimate(hours, pricing),
    fmt = (n: number) => money(n, w.profile.currency);
  const series = [
    { name: "Current", ...cost(p) },
    { name: "What if", ...c },
    ...p.scenarios.map((s) => ({
      name: s.name,
      ...estimate(s.hours, s.pricing),
    })),
  ];
  const labels = {
    rate: "Hourly rate",
    day: "Hours per day",
    team: "People",
    buffer: "Risk buffer %",
    external: "External costs",
    testing: "Testing hours",
  };
  const totalHours = Math.max(1, hours + pricing.testing);
  const devPct = Math.round((hours / totalHours) * 100);
  const testPct = 100 - devPct;

  return (
    <>
      <div className="row spread">
        <h2>{simulation ? "What if?" : "Estimate"}</h2>
        <Link href={"/simulator/" + p.id}>Open simulator ↗</Link>
      </div>
      <div className="columns">
        <div className="card stack">
          <h3>Modules</h3>
          {rows.map((r) => (
            <div className="row spread" key={r.id}>
              <label>
                <input
                  type="checkbox"
                  disabled={!simulation}
                  checked={selected.includes(r.id)}
                  onChange={(e) =>
                    toggle(
                      e.target.checked
                        ? [...selected, r.id]
                        : selected.filter((x) => x !== r.id),
                    )
                  }
                />{" "}
                {r.title}
              </label>
              {simulation ? (
                <span>{r.hours} h</span>
              ) : (
                <input
                  aria-label={r.title + " hours"}
                  className="number"
                  type="number"
                  min={0}
                  defaultValue={r.hours}
                  onBlur={(e) => {
                    if (+e.target.value !== r.hours)
                      void act({
                        op: "review",
                        id: r.id,
                        text: "Edit",
                        name: r.title,
                        hours: +e.target.value,
                      });
                  }}
                />
              )}
            </div>
          ))}
          <div className="columns">
            {(Object.keys(labels) as (keyof Pricing)[]).map((k) => {
              const range = sliderRanges[k];
              return (
                <label key={k}>
                  {labels[k]}
                  <input
                    type="number"
                    min={["team", "day"].includes(k) ? 1 : 0}
                    value={pricing[k]}
                    onChange={(e) =>
                      set({
                        ...pricing,
                        [k]: Math.max(
                          ["team", "day"].includes(k) ? 1 : 0,
                          Math.floor(+e.target.value),
                        ),
                      })
                    }
                  />
                  {range && (
                    <input
                      aria-label={labels[k] + " slider"}
                      type="range"
                      min={range[0]}
                      max={range[1]}
                      value={Math.min(range[1], Math.max(range[0], pricing[k]))}
                      onChange={(e) =>
                        set({ ...pricing, [k]: +e.target.value })
                      }
                    />
                  )}
                </label>
              );
            })}
          </div>
          {simulation && (
            <>
              <label>
                Budget
                <input
                  type="number"
                  value={budget}
                  onChange={(e) => change(+e.target.value)}
                />
              </label>
              <label>
                Target · {target} working days
                <input
                  type="range"
                  min={1}
                  max={180}
                  value={target}
                  onChange={(e) => limit(+e.target.value)}
                />
              </label>
              <label>
                Scenario name (optional)
                <input
                  placeholder={"Scenario " + (p.scenarios.length + 1)}
                  value={scenarioName}
                  maxLength={120}
                  onChange={(e) => setScenarioName(e.target.value)}
                />
              </label>
            </>
          )}
          <Button
            onClick={async () => {
              const finalName =
                scenarioName.trim() || "Scenario " + (p.scenarios.length + 1);
              const res = await act({
                op: simulation ? "scenario" : "price",
                pricing,
                hours,
                name: finalName,
              });
              if (res && simulation) setScenarioName("");
            }}
          >
            {simulation ? "Save scenario" : "Save estimate"}
          </Button>
        </div>
        <div className="stack">
          <div className="brief stack">
            <small>Indicative estimate</small>
            <h1>{fmt(c.total)}</h1>
            <p>
              {c.hours} hours · {c.days} working days
            </p>
          </div>
          <div className="card stack">
            <div className="timelineWrap">
              <div className="row spread">
                <small>Development · {hours} h ({devPct}%)</small>
                <small>Testing · {pricing.testing} h ({testPct}%)</small>
              </div>
              <div
                className="timelineBar"
                role="img"
                aria-label={
                  "Development " + devPct + "% and testing " + testPct + "%"
                }
              >
                <span className="devSeg" style={{ width: devPct + "%" }} />
                <span className="testSeg" style={{ width: testPct + "%" }} />
              </div>
            </div>
            <p>
              Labour {fmt(c.labor)} + extras {fmt(c.base - c.labor)} + buffer{" "}
              {fmt(c.risk)}
            </p>
            <p>
              Optimistic {fmt(c.low)} · Conservative {fmt(c.high)}
            </p>
            <small>
              35% sequential work, remainder split across people. Testing
              follows development. Range from 90% of subtotal to 125% of
              estimate.
            </small>
            {simulation && (
              <>
                <strong>
                  {c.total > budget * 100 || c.days > target
                    ? "At risk · move optional modules to phase two"
                    : "Within budget and target"}
                </strong>
                <ResponsiveContainer width="100%" height={185}>
                  <BarChart
                    data={series.map((x) => ({ ...x, total: x.total / 100 }))}
                  >
                    <XAxis dataKey="name" />
                    <Tooltip />
                    <Bar dataKey="total" fill="var(--gold)" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="tableScroll">
                  <table className="compareTable">
                    <thead>
                      <tr>
                        <th>Scenario</th>
                        <th>Hours</th>
                        <th>Days</th>
                        <th>Estimate</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {series.map((s, idx) => (
                        <tr key={s.name + idx}>
                          <td>{s.name}</td>
                          <td>{s.hours} h</td>
                          <td>{s.days} d</td>
                          <td>{fmt(s.total)}</td>
                          <td>
                            {idx >= 2 && (
                              <button
                                type="button"
                                aria-label={"Delete " + s.name}
                                onClick={() =>
                                  void act({
                                    op: "deleteScenario",
                                    hours: idx - 2,
                                  })
                                }
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {p.scenarios.map((s, idx) => (
                  <small key={s.name + idx}>
                    {s.name} · {fmt(estimate(s.hours, s.pricing).total)} /{" "}
                    {estimate(s.hours, s.pricing).days} days
                  </small>
                ))}
              </>
            )}
            <Link href={path(p, "documents")}>Prepare project brief ↗</Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Planning({ tab }: { tab: string }) {
  const { p } = useWork();
  if (tab === "dependencies") return <Graph />;
  if (tab === "history") return <History />;
  if (tab === "risks") {
    const s = readiness(p);
    const hasEstimation = included(p).length > 0;
    const hasProposal = Boolean(p.doc);
    const hasApproval = p.links.some(
      (l) => l.state === "Approved" && l.version === p.version,
    );
    const audit = [
      {
        stage: "Estimation",
        ready: hasEstimation,
        status: hasEstimation ? "Available" : "Review required",
        href: path(p, "estimation"),
      },
      {
        stage: "Proposal",
        ready: hasProposal,
        status: hasProposal ? "Drafted" : "Pending",
        href: path(p, "documents"),
      },
      {
        stage: "Client approval",
        ready: hasApproval,
        status: hasApproval ? "Approved" : "Pending",
        href: path(p, "approvals"),
      },
      {
        stage: "Development",
        ready: hasApproval && p.tasks.length > 0,
        status:
          hasApproval && p.tasks.length > 0
            ? "In delivery"
            : hasApproval
              ? "Ready for tasks"
              : "Await approval",
        href: path(p, "tasks"),
      },
    ];
    return (
      <div className="card stack">
        <h2>
          Readiness · {s.percent ?? "Insufficient information"}
          {s.percent !== null ? "%" : ""}
        </h2>
        <p>
          {s.resolved} resolved · {s.total - s.resolved} unresolved
        </p>
        <div className="auditGrid" aria-label="Pre-development audit">
          {audit.map((row) => (
            <Link key={row.stage} href={row.href} className="auditCard">
              <strong>{row.stage}</strong>
              <span className={row.ready ? "badge okBadge" : "badge"}>
                {row.status}
              </span>
            </Link>
          ))}
        </div>
        {openQuestions(p).map((k) => (
          <div key={k} className="item">
            <div>
              {humanLabel(k)} ·{" "}
              {["budget", "deadline"].includes(k) ? "High" : "Medium"}
              <small>{prompts[k]}</small>
            </div>
          </div>
        ))}
        {current(p)
          .filter(
            (x) => x.review !== "Accepted" || x.title.includes("awaiting"),
          )
          .map((r) => (
            <Link key={r.id} className="item" href={path(p)}>
              <div>
                {r.change ? "Scope risk" : "Review"} · {r.title}
                <small>{r.quote}</small>
              </div>
            </Link>
          ))}
      </div>
    );
  }
  return <PricingView simulation={tab === "simulator"} />;
}
