import { useState } from "react";
import { useWork, path, date } from "@/frontend/lib/client";
import {
  cost,
  estimate,
  current,
  included,
  dependencies,
  money,
  readiness,
  questions,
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
        <blockquote>
          {r.title} · “{r.quote}”
        </blockquote>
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
    [index, set] = useState(p.history.length - 1);
  const a = p.history[index],
    prev = p.history[index - 1];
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
        {date(a.at)} · {a.label}
      </p>
      <h3>
        {prev && money(cost(prev).total, w.profile.currency) + " → "}
        {money(cost(a).total, w.profile.currency)}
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
            {date(e.at)} · {e.label}
          </small>
        ))}
    </div>
  );
}
function PricingView({ simulation }: { simulation: boolean }) {
  const { p, w, act } = useWork(),
    [pricing, set] = useState(p.pricing),
    [selected, toggle] = useState(included(p).map((r) => r.id)),
    [budget, change] = useState(50000),
    [target, limit] = useState(30);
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
              </label>
            ))}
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
            </>
          )}
          <Button
            onClick={() =>
              act({
                op: simulation ? "scenario" : "price",
                pricing,
                hours,
                name: "Scenario " + (p.scenarios.length + 1),
              })
            }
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
            {k} · {["budget", "deadline"].includes(k) ? "High" : "Medium"}
            <small>{prompts[k]}</small>
          </div>
        ))}
        {current(p)
          .filter(
            (x) => x.review !== "Accepted" || x.title.includes("awaiting"),
          )
          .map((r) => (
            <Link key={r.id} href={path(p)}>
              {r.change ? "Scope risk" : "Review"} · {r.title}
              <small>{r.quote}</small>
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
