import { useState, useEffect, useRef } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { motion } from "motion/react";
import { toast } from "sonner";
import Link from "next/link";
import { Button } from "@/frontend/components/ui/button";
import { date, path, useWork, values } from "@/frontend/lib/client";
import {
  current,
  dependencies,
  estimate,
  money,
  prompts,
  questions,
  readiness,
  reply,
  Requirement,
} from "@/shared/engine";
function Evidence({ r }: { r: Requirement }) {
  const { p } = useWork(),
    m = p.messages.find((x) => x.id === r.mid);
  if (!m) return null;
  const index = m.text.indexOf(r.quote);
  return (
    <div className="evidence">
      <small>
        {m.channel} · {date(m.at)} · {r.origin}
      </small>
      {m.text.slice(0, index)}
      <mark>{r.quote}</mark>
      {m.text.slice(index + r.quote.length)}
    </div>
  );
}
function Line({ id }: { id: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current!,
      root = svg.closest(".review")!,
      target = root.querySelector("#r" + id)!,
      mark = root.querySelector("mark")!;
    if (!target || !mark) return;
    let frame = 0;
    const draw = () => {
      const a = target.getBoundingClientRect(),
        b = mark.getBoundingClientRect(),
        c = svg.getBoundingClientRect();
      const x = a.right - c.left,
        y = a.top + 26 - c.top,
        u = b.left - c.left,
        v = b.top + 8 - c.top;
      svg
        .querySelector("path")
        ?.setAttribute(
          "d",
          "M" +
            x +
            " " +
            y +
            " C " +
            (x + 30) +
            " " +
            y +
            " " +
            (x + 10) +
            " " +
            v +
            " " +
            u +
            " " +
            v,
        );
    };
    const scheduleDraw = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
    };
    draw();
    const observer = new ResizeObserver(scheduleDraw);
    observer.observe(root);
    observer.observe(target);
    window.addEventListener("scroll", scheduleDraw, true);
    window.addEventListener("resize", scheduleDraw);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", scheduleDraw, true);
      window.removeEventListener("resize", scheduleDraw);
    };
  }, [id]);
  return (
    <svg className="connector" ref={ref} aria-hidden>
      <path />
    </svg>
  );
}
function Actions({ r }: { r: Requirement }) {
  const { act } = useWork();
  return (
    <>
      <div className="actions">
        {[
          "Accepted",
          "Rejected",
          "Clarify",
          "Excluded",
          ...(r.change ? ["Negotiate", "Future"] : []),
        ].map((a, i) => (
          <button
            key={a}
            disabled={r.review === a}
            onClick={() => act({ op: "review", id: r.id, text: a })}
          >
            {
              [
                "Accept",
                "Reject",
                "Clarify",
                "Mark excluded",
                "Negotiate",
                "Future phase",
              ][i]
            }
          </button>
        ))}
      </div>
      <details>
        <summary>Edit requirement</summary>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const fields = values(e.currentTarget);
            act({
              op: "review",
              text: "Edit",
              id: r.id,
              name: fields.title,
              hours: +fields.hours,
              fields,
            });
          }}
        >
          <label>
            Title
            <input name="title" defaultValue={r.title} required />
          </label>
          <label>
            Development hours
            <input
              type="number"
              min="0"
              name="hours"
              defaultValue={r.hours}
              required
            />
          </label>
          <label>
            Priority
            <select name="priority" defaultValue={r.priority}>
              {["Low", "Medium", "High", "Critical"].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <Button>Save changes</Button>
        </form>
      </details>
    </>
  );
}
function ChangeImpact({ item }: { item: Requirement }) {
  const { p, w } = useWork();
  const before = p.req.find((r) => r.id === item.replaces);
  const diff =
    (item.status === "Excluded" ? 0 : item.hours) -
    (before?.status === "Confirmed" ? before.hours : 0);
  const delta = estimate(Math.abs(diff), {
    ...p.pricing,
    testing: 0,
    external: 0,
  });
  return (
    <>
      <small>
        Previous ·{" "}
        {before ? before.title + " / " + before.status : "Outside scope"}
      </small>
      <p>
        Proposed · {item.status} · {diff} h
      </p>
      <p>
        {diff < 0 ? "Potential reduction" : "Additional estimate"} ·{" "}
        {money(delta.total, w.profile.currency)} · {delta.days} working days
      </p>
      <small>
        Risk · {before || diff > 16 ? "High" : "Medium"} · Review dependencies
        before agreeing.
      </small>
    </>
  );
}
export function Requirements({ scope }: { scope: boolean }) {
  const { p } = useWork(),
    [selected, set] = useState(""),
    [filter, show] = useState("All");
  const list = current(p)
    .filter((r) => !scope || r.change)
    .filter(
      (r) => filter === "All" || r.review === filter || r.status === filter,
    );
  const r = list.find((x) => x.id === selected) || list[0],
    score = readiness(p);
  const baseline = p.links.find((l) => l.state === "Approved");
  return (
    <>
      <div className="row spread">
        <h2>{scope ? "Scope changes" : "Requirement review"}</h2>
        <Link href={path(p, "conversations")}>Import message ↗</Link>
      </div>
      <small>
        {p.source} · {score.percent ?? "—"}% ready · {score.resolved} of{" "}
        {score.total} resolved · Version {p.version}
      </small>
      {scope && baseline && (
        <details>
          <summary>Approved baseline · v{baseline.version}</summary>
          <article className="sheet">{baseline.doc}</article>
        </details>
      )}
      <div className="actions">
        {["All", "Pending", "Accepted", "Ambiguous", "Excluded"].map((x) => (
          <button key={x} disabled={filter === x} onClick={() => show(x)}>
            {x}
          </button>
        ))}
      </div>
      <div className="columns review">
        <div className="card">
          {!list.length && "No matching decisions."}
          {list.map((x) => (
            <button
              className={"item " + (x === r ? "chosen" : "")}
              key={x.id}
              id={"r" + x.id}
              onClick={() => {
                set(x.id);
                if (innerWidth < 850)
                  document.querySelector(".inspect")?.scrollIntoView();
              }}
            >
              <span>
                {x.title}
                <small>
                  R{p.req.indexOf(x) + 1} · {x.status} · {x.review}
                </small>
              </span>
              <span className="badge">
                {x.change ? "Change" : x.hours + " h"}
              </span>
            </button>
          ))}
        </div>
        {r && (
          <div className="card stack inspect" key={r.id}>
            <h3>{r.title}</h3>
            <Evidence r={r} />
            {r.change && (
              <>
                <ChangeImpact item={r} />
                <p>{dependencies(r).join(" · ")}</p>
              </>
            )}
            <Actions r={r} />
            <Link href={path(p, "history")}>View history ↗</Link>
          </div>
        )}
        {r && <Line id={r.id} />}
      </div>
      <Questions />
      <Link href={path(p, "estimation")}>Continue to estimation →</Link>
    </>
  );
}
function Questions() {
  const { p } = useWork();
  return (
    <div className="card stack">
      <h3>Clarification questions</h3>
      {questions(p).map((k) => (
        <p key={k}>
          {prompts[k]}
          {p.asked.includes(k) && <small>Asked · awaiting response</small>}
        </p>
      ))}
      <Link href={"/inbox/" + p.id}>Review reply in inbox ↗</Link>
    </div>
  );
}
export function Conversation() {
  const { w, p, act, busy } = useWork(),
    [filter, set] = useState("All"),
    [term, search] = useState(""),
    [input, write] = useState(""),
    [out, send] = useState(false),
    [channel, source] = useState<
      "Manual" | "WhatsApp" | "Gmail" | "Document" | "Transcript"
    >("Manual"),
    [chosen, pick] = useState(""),
    [loading, load] = useState(false),
    [limit, more] = useState(20),
    [quote, select] = useState({ mid: "", text: "" });
  const r = current(p).find((x) => x.id === chosen);
  const left = (
    <div className="stack">
      <input
        aria-label="Search messages"
        placeholder="Search messages"
        onChange={(e) => search(e.target.value.toLowerCase())}
      />
      <select aria-label="Channel" onChange={(e) => set(e.target.value)}>
        {["All", "Unread", "Gmail", "WhatsApp", "Archived"].map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      {w.projects
        .filter(
          (x) =>
            (x.client + x.name + x.messages.map((m) => m.text).join(" "))
              .toLowerCase()
              .includes(term) &&
            (filter === "Archived"
              ? x.archived
              : !x.archived &&
                (filter === "All" ||
                  (filter === "Unread" && x.unread) ||
                  x.channel === filter)),
        )
        .map((x) => (
          <Link
            className={x === p ? "chosen" : ""}
            key={x.id}
            href={"/inbox/" + x.id}
          >
            {x.unread ? "• " : ""}
            {x.client}
            <small className="clip">{x.messages.at(-1)?.text}</small>
          </Link>
        ))}
    </div>
  );
  const center = (
    <div className="stack">
      <h2>
        {p.client} · {p.name}
      </h2>
      <div className="actions">
        <button onClick={() => act({ op: "archive" })}>
          {p.archived ? "Unarchive" : "Archive"}
        </button>
        <button onClick={() => act({ op: "seen" })}>Mark read</button>
        <button onClick={() => act({ op: "mode", text: "Manual" })}>
          Human takeover
        </button>
      </div>
      <label>
        Communication mode
        <select
          value={p.mode}
          onChange={(e) => act({ op: "mode", text: e.target.value })}
        >
          <option>Manual</option>
          <option>Assisted</option>
          {w.demo && <option>Autopilot</option>}
        </select>
      </label>
      {p.messages.length > limit && (
        <button onClick={() => more(limit + 20)}>Earlier messages</button>
      )}
      {p.messages.slice(-limit).map((m) => (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={"bubble " + (m.out ? "out" : "")}
          id={"m" + m.id}
          key={m.id}
          onMouseUp={() => {
            const text = window.getSelection()?.toString().trim();
            if (text && m.text.includes(text)) select({ mid: m.id, text });
          }}
        >
          <small>
            {m.out ? "You · recorded" : p.client} · {m.channel} · {date(m.at)}
          </small>
          {r?.mid === m.id ? <Evidence r={r} /> : m.text}
        </motion.div>
      ))}
      {quote.text && (
        <button
          onClick={() => {
            const name = prompt("Requirement title", quote.text.slice(0, 100));
            if (name)
              act({ op: "manual", id: quote.mid, text: quote.text, name });
          }}
        >
          Create requirement from “{quote.text.slice(0, 50)}”
        </button>
      )}
      <div className="actions">
        <button disabled={!out} onClick={() => send(false)}>
          Import
        </button>
        <button disabled={out} onClick={() => send(true)}>
          Reply
        </button>
        <button
          onClick={() => {
            send(true);
            write(
              questions(p)
                .filter((k) => !p.asked.includes(k))
                .slice(0, 3)
                .map((k) => prompts[k])
                .join("\n") ||
                "Thank you. I’ll review the brief and follow up.",
            );
          }}
        >
          Generate questions
        </button>
      </div>
      {w.demo && (
        <button
          className="badge"
          onClick={() => {
            write(p.client === "Mira" ? reply : "Can we also add a dashboard?");
            send(false);
            source("WhatsApp");
          }}
        >
          Simulate client reply
        </button>
      )}
      <textarea
        aria-label="Message"
        value={input}
        onChange={(e) => write(e.target.value)}
        placeholder={out ? "Draft a reply" : "Paste a client message…"}
      />
      <select
        aria-label="Message source"
        value={channel}
        onChange={(e) => source(e.target.value as typeof channel)}
      >
        {["Manual", "WhatsApp", "Gmail", "Document", "Transcript"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      {!out && (
        <label>
          {loading ? "Reading…" : "Extract text from a file"}
          <input
            type="file"
            disabled={loading}
            accept=".txt,.pdf,.docx,.png,.jpg,.jpeg,.wav,.mp3,.ogg"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              load(true);
              try {
                const text = await (
                  await import("@/frontend/lib/files")
                ).read(file);
                write(text);
                source(
                  file.type.startsWith("audio") ? "Transcript" : "Document",
                );
              } catch (e) {
                toast.error((e as Error).message);
              } finally {
                load(false);
              }
            }}
          />
        </label>
      )}
      <div className="row">
        <Button
          disabled={busy || !input.trim()}
          onClick={async () => {
            if (
              await act({ op: out ? "reply" : "message", text: input, channel })
            )
              write("");
          }}
        >
          {busy ? "Saving…" : out ? "Record reply" : "Import & analyse"}
        </Button>
        <button
          onClick={() =>
            navigator.clipboard
              .writeText(input)
              .then(() => toast.success("Copied"))
              .catch(() => toast.error("Copy unavailable"))
          }
        >
          Copy
        </button>
      </div>
      <small>Replies are recorded locally. No external message is sent.</small>
    </div>
  );
  const right = (
    <div className="stack">
      <h3>Intelligence</h3>
      <small>
        {p.source} · {readiness(p).percent ?? "—"}% ready
      </small>
      <Link href={path(p, "scope")}>
        {current(p).filter((r) => r.change).length} scope changes ↗
      </Link>
      <Link href={path(p)}>Review requirements ↗</Link>
      {current(p).map((x) => (
        <button
          className="text-left"
          key={x.id}
          onClick={() => {
            pick(x.id);
            document
              .getElementById("m" + x.mid)
              ?.scrollIntoView({ block: "center" });
          }}
        >
          {x.title}
          <small>
            {x.status} · {x.review}
          </small>
        </button>
      ))}
      <Questions />
    </div>
  );
  return (
    <>
      <h1>Inbox</h1>
      <div className="panels">
        <Group orientation="horizontal">
          {[left, center, right].map((x, i) => (
            <PanelPart key={i} i={i}>
              {x}
            </PanelPart>
          ))}
        </Group>
      </div>
      <div className="smallPanels stack">
        <details>
          <summary>Conversations</summary>
          {left}
        </details>
        {center}
        <details>
          <summary>Intelligence</summary>
          {right}
        </details>
      </div>
    </>
  );
}
function PanelPart({ i, children }: { i: number; children: React.ReactNode }) {
  return (
    <>
      {i > 0 && <Separator className="resize" />}
      <Panel minSize="16%" defaultSize={["24%", "46%", "30%"][i]}>
        <div className="panelContent">{children}</div>
      </Panel>
    </>
  );
}
export function Assistant() {
  const { p } = useWork(),
    [term, set] = useState("payments");
  const keywords =
    term
      .toLowerCase()
      .match(/[a-z]{4,}/g)
      ?.map((x) => x.replace(/s$/, "")) || [];
  const matches = p.messages.filter((m) =>
    keywords.some((k) => m.text.toLowerCase().includes(k)),
  );
  return (
    <div className="card stack">
      <h2>Project memory</h2>
      <small>Local evidence search · {p.name}</small>
      <input
        aria-label="Ask about this project"
        value={term}
        onChange={(e) => set(e.target.value)}
      />
      {/missing|clarif/i.test(term) && <Questions />}
      {matches.map((m) => (
        <Link
          className="bubble"
          key={m.id}
          href={"/inbox/" + p.id + "#m" + m.id}
        >
          {m.text}
          <small>
            {date(m.at)} · {m.channel}
          </small>
        </Link>
      ))}
      {!matches.length && "No matching messages."}
    </div>
  );
}
