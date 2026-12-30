import { assumptions, schedule, finish } from "@/lib/schedule";
import { pricing as schema } from "@/lib/commands";
import { useState } from "react";
import { useWork, path, date } from "@/lib/client";
import {
  cost,
  estimate,
  current,
  included,
  deliverable,
  dependencies,
  money,
  readiness,
  questions,
  prompts,
  Pricing,
} from "@/lib/engine";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from "recharts";
import { ReactFlow, Controls, Background, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
function Graph() {
  const { p, act } = useWork(),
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
        <blockquote>
          {r.title} · “{r.quote}”
        </blockquote>
      )}
      {r && related.length > 0 && (
        <div className="actions">
          Prerequisites · {p.reviewedDeps?.[r.id] || "Pending"}
          {["Confirmed", "Rejected"].map((text) => (
            <button
              key={text}
              onClick={() => act({ op: "dependency", id: r.id, text })}
            >
              {text}
            </button>
          ))}
        </div>
      )}
      {items.map((r) => (
        <button
          className={active === r ? "item chosen" : "item"}
          key={r.id}
          onClick={() => pick(r.id)}
        >
          {r.title}
          <small>{dependencies(r).join(", ") || "No suggestions"}</small>
        </button>
      ))}
    </div>
  );
}
function History() {
  const { p, w, act } = useWork(),
    [index, set] = useState(Math.max(0, p.history.length - 1));
  const a = p.history[index] || p.history.at(-1),
    prev = p.history[index - 1];
  if (!a) return <p>No history recorded yet.</p>;
  return (
    <div className="card stack">
      <h2>Project replay · v{a.version}</h2>
      <input
        aria-label="Version"
        type="range"
        min={0}
        max={p.history.length - 1}
        value={index}
        onChange={(e) => set(+e.target.value)}
      />
      <p>
        {date(a.at, w.profile.timezone)} · {a.label}
      </p>
      <h3>
        {prev && money(cost(prev).total, p.currency) + " → "}
        {money(cost(a).total, p.currency)}
      </h3>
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
            {date(e.at, w.profile.timezone)} · {e.label}
          </small>
        ))}
    </div>
  );
}
function PricingView({ simulation }: { simulation: boolean }) {
  const { p, w, act } = useWork(),
    [pricing, set] = useState(p.pricing),
    [scenarioName, nameScenario] = useState(""),
    [selected, toggle] = useState(
      included(p)
        .filter(deliverable)
        .map((r) => r.id),
    ),
    [settings, update] = useState(() => ({
      ...assumptions(p, w.profile.timezone),
      weekdays: w.profile.weekdays || "12345",
    }));
  const valid =
    schema.safeParse(pricing).success &&
    (!simulation || schedule.safeParse(settings).success);
  const rows = current(p).filter(
      (r) => deliverable(r) && r.status !== "Excluded",
    ),
    hours = rows
      .filter((r) => selected.includes(r.id))
      .reduce((s, r) => s + r.hours, 0);
  const c = estimate(hours, pricing),
    fmt = (n: number) => money(n, p.currency);
  const end = finish(settings, c.days);
  const seenNames = new Map<string, number>();
  const uniqueLabel = (raw: string) => {
    const count = (seenNames.get(raw) || 0) + 1;
    seenNames.set(raw, count);
    return count > 1 ? raw + " (" + count + ")" : raw;
  };
  const series = [
    { name: uniqueLabel("Current"), ...cost(p) },
    { name: uniqueLabel("What if"), ...c },
    ...p.scenarios.map((s) => ({
      name: uniqueLabel(s.name),
      ...estimate(s.hours, s.pricing),
    })),
  ];
  const labels = {
    rate: "Hourly rate",
    serial: "Sequential work %",
    availability: "Availability %",
    day: "Hours per day",
    team: "People",
    buffer: "Risk buffer %",
    external: "External costs",
    testing: "Testing hours",
  };
  return (
    <>
      <div className="row spread">
        <h2>{simulation ? "What if?" : "Estimate"}</h2>
        {!simulation ? (
          <Link href={"/simulator/" + p.id}>Open simulator ↗</Link>
        ) : (
          <Link href={path(p, "estimation")}>Edit estimate ↗</Link>
        )}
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
                  max={100000}
                  required
                  className="number"
                  type="number"
                  min={0}
                  defaultValue={r.hours}
                  onBlur={(e) => {
                    if (!e.target.reportValidity()) return;
                    if (+e.target.value !== r.hours)
                      act({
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
            {(Object.keys(labels) as (keyof Pricing)[]).map((k) => (
              <label key={k}>
                {labels[k]}
                <input
                  type="number"
                  min={
                    ["rate", "team", "day", "availability"].includes(k) ? 1 : 0
                  }
                  value={Number.isNaN(pricing[k]) ? "" : pricing[k]}
                  onChange={(e) =>
                    set({ ...pricing, [k]: e.target.valueAsNumber })
                  }
                />
              </label>
            ))}
          </div>
          {simulation && (
            <>
              <label>
                Client budget · {p.currency}
                <input
                  type="number"
                  min={0}
                  placeholder="Unresolved"
                  value={settings.budget}
                  onChange={(e) =>
                    update({ ...settings, budget: e.target.value })
                  }
                />
              </label>
              <label>
                Start
                <input
                  type="date"
                  value={settings.start}
                  onChange={(e) =>
                    update({ ...settings, start: e.target.value })
                  }
                />
              </label>
              <label>
                Target date · {settings.target || "Unresolved"}
                <input
                  type="date"
                  value={settings.target}
                  onChange={(e) =>
                    update({ ...settings, target: e.target.value })
                  }
                />
              </label>
              <div className="row">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (day, i) => (
                    <label key={day}>
                      <input
                        type="checkbox"
                        checked={settings.weekdays.includes(String(i))}
                        onChange={(e) =>
                          update({
                            ...settings,
                            weekdays: e.target.checked
                              ? settings.weekdays + i
                              : settings.weekdays.replace(String(i), ""),
                          })
                        }
                      />
                      {day}
                    </label>
                  ),
                )}
              </div>
              <label>
                Holidays · YYYY-MM-DD, comma separated
                <input
                  value={settings.holidays}
                  onChange={(e) =>
                    update({ ...settings, holidays: e.target.value })
                  }
                />
              </label>
              <label>
                Scenario name
                <input
                  maxLength={120}
                  placeholder={"Scenario " + (p.scenarios.length + 1)}
                  value={scenarioName}
                  onChange={(e) => nameScenario(e.target.value)}
                />
              </label>
              {p.scenarios.map((s, i) => (
                <div className="row spread" key={i}>
                  {s.settings && (
                    <button
                      onClick={() => {
                        const activeIds = new Set(rows.map((r) => r.id));
                        const savedIds = s.selected || [];
                        const kept = savedIds.filter((id) => activeIds.has(id));
                        const pruned = savedIds.length - kept.length;
                        toggle(kept);
                        set(s.pricing);
                        update(schedule.parse(s.settings));
                        nameScenario(s.name);
                        if (pruned > 0)
                          toast.info(
                            pruned +
                              " previously selected module(s) are no longer active and were removed from selection.",
                          );
                      }}
                    >
                      Load {s.name} · {s.hours} h saved · recalculates using
                      current modules
                    </button>
                  )}
                  <button
                    aria-label={"Delete " + s.name}
                    onClick={() => {
                      if (confirm("Delete " + s.name + "?"))
                        act({ op: "deleteScenario", hours: i });
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </>
          )}
          {!valid && (
            <p role="alert">
              Check numeric ranges, holidays and working days.{" "}
              {schema
                .safeParse(pricing)
                .error?.issues.map((x) => x.path.join(" ") + " " + x.message)
                .join(", ")}
            </p>
          )}
          <Button
            disabled={!valid}
            onClick={async () => {
              const saved = await act({
                op: simulation ? "scenario" : "price",
                pricing,
                selected: selected.filter((id) =>
                  rows.some((r) => r.id === id),
                ),
                fields: settings,
                name:
                  scenarioName.trim() || "Scenario " + (p.scenarios.length + 1),
              });
              if (saved && simulation) nameScenario("");
            }}
          >
            {simulation ? "Save scenario" : "Save estimate"}
          </Button>
        </div>
        <div className="stack">
          <div className="brief stack">
            <small>Indicative estimate</small>
            {rows.some(
              (r) =>
                selected.includes(r.id) && !r.hours && r.origin !== "Edited",
            ) && (
              <p>
                Partial estimate · enter hours for unestimated modules before
                quoting.
              </p>
            )}
            <h1>{fmt(c.total)}</h1>
            <p>
              {c.hours} hours · {c.days} working days
            </p>
          </div>
          <div className="card stack">
            <p>
              Labour {fmt(c.labor)} + extras {fmt(c.base - c.labor)} + buffer{" "}
              {fmt(c.risk)}
            </p>
            <p>
              Optimistic {fmt(c.low)} · Conservative {fmt(c.high)}
            </p>
            <small>
              {pricing.serial}% sequential work at {pricing.availability}%
              availability, remainder split across people. Testing follows
              development. Range from 90% of subtotal to 125% of estimate.
            </small>
            {simulation && (
              <>
                <strong>
                  {!settings.budget
                    ? "Budget unresolved"
                    : c.total > +settings.budget * 100
                      ? "Over budget"
                      : "Within budget"}{" "}
                  · Finish {end || "unavailable"} ·{" "}
                  {!settings.target || !end
                    ? "Schedule unresolved"
                    : end > settings.target
                      ? "After target"
                      : "Within target"}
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
                {series.map((s) => (
                  <small key={s.name}>
                    {s.name} · {fmt(s.total)} / {s.days} days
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
    return (
      <div className="card stack">
        <h2>
          Readiness · {s.percent ?? "Insufficient information"}
          {s.percent !== null ? "%" : ""}
        </h2>
        <p>
          {s.resolved} resolved · {s.total - s.resolved} unresolved
        </p>
        {questions(p).map((k) => (
          <div key={k} className="item">
            {k.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}{" "}
            · {["budget", "deadline"].includes(k) ? "High" : "Medium"}
            <small>{prompts[k]}</small>
          </div>
        ))}
        {current(p)
          .filter(
            (x) =>
              x.risk || x.review !== "Accepted" || x.title.includes("awaiting"),
          )
          .map((r) => (
            <Link key={r.id} href={path(p)}>
              {r.change ? "Scope risk" : "Review"} · {r.title}
              <small>{r.quote}</small>
              <p>
                {r.risk ||
                  "Confirm " +
                    r.title +
                    " with " +
                    p.client +
                    " before committing to delivery."}
              </p>
            </Link>
          ))}
        <p>
          Estimation · {included(p).length ? "Available" : "Review required"} /
          Proposal · {p.doc ? "Drafted" : "Pending"} / Development ·{" "}
          {p.links.some(
            (l) => l.state === "Approved" && l.version === p.version,
          )
            ? "Approved"
            : "Await approval"}
        </p>
      </div>
    );
  }
  return <PricingView simulation={tab === "simulator"} />;
}
