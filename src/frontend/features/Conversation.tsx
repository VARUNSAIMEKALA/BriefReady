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
  humanLabel,
  money,
  openQuestions,
  prompts,
  readiness,
  reply,
  Requirement,
} from "@/shared/engine";

function Evidence({ r }: { r: Requirement }) {
  const { p } = useWork(),
    m = p.messages.find((x) => x.id === r.mid);
  if (!m) return null;
  const index = m.text.indexOf(r.quote);
  if (index < 0)
    return (
      <div className="evidence">
        <small>
          {m.channel} · {date(m.at)} · {r.origin}
        </small>
        <mark>{r.quote}</mark>
      </div>
    );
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
            void act({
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

const reqFilters = [
  "All",
  "Pending",
  "Accepted",
  "Rejected",
  "Clarify",
  "Negotiate",
  "Future",
  "Ambiguous",
  "Excluded",
];

export function Requirements({ scope }: { scope: boolean }) {
  const { p } = useWork(),
    [selected, set] = useState(""),
    [filter, show] = useState("All"),
    [term, setTerm] = useState("");
  const q = term.trim().toLowerCase();
  const sourceList = scope
    ? current(p).filter((r) => r.change)
    : filter === "Rejected" || filter === "Future"
      ? p.req
      : current(p);
  const list = sourceList
    .filter(
      (r) => filter === "All" || r.review === filter || r.status === filter,
    )
    .filter(
      (r) =>
        !q ||
        (r.title + " " + r.quote + " " + r.key).toLowerCase().includes(q),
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
      <input
        id="requirements-search"
        name="requirementsSearch"
        aria-label="Search requirements"
        placeholder="Search requirements, quotes or categories"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />
      <div className="actions">
        {reqFilters.map((x) => (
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
                <span className="row" style={{ gap: 6, marginTop: 4 }}>
                  <span className="badge">{x.priority}</span>
                  <span className="badge">{x.origin}</span>
                  <span className="badge">{humanLabel(x.key)}</span>
                </span>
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
            <div className="row" style={{ gap: 6 }}>
              <span className="badge">{r.priority}</span>
              <span className="badge">{r.origin}</span>
              <span className="badge">{humanLabel(r.key)}</span>
            </div>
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

function Questions({
  onUse,
  inInbox = false,
}: {
  onUse?: (questionText: string) => void;
  inInbox?: boolean;
}) {
  const { p, act } = useWork();
  const active = openQuestions(p);
  const dismissedCount = (p.dismissedQuestions || []).length;
  return (
    <div className="card stack">
      <div className="row spread">
        <h3>Clarification questions</h3>
        {dismissedCount > 0 && <small>{dismissedCount} dismissed</small>}
      </div>
      {!active.length ? (
        <small>No open clarification questions.</small>
      ) : (
        active.map((k) => (
          <div className="item stack" style={{ alignItems: "stretch" }} key={k}>
            <div>
              {prompts[k]}
              {p.asked.includes(k) && (
                <small>Asked · awaiting response</small>
              )}
            </div>
            <div className="actions">
              {onUse && (
                <button
                  type="button"
                  onClick={() => onUse(prompts[k])}
                >
                  Use in reply
                </button>
              )}
              <button
                type="button"
                onClick={() => void act({ op: "dismissQuestion", id: k })}
              >
                Dismiss
              </button>
            </div>
          </div>
        ))
      )}
      {!inInbox && (
        <Link href={"/inbox/" + p.id}>Review reply in inbox ↗</Link>
      )}
    </div>
  );
}

function dayHeading(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  const key = (x: Date) =>
    x.getFullYear() + "-" + x.getMonth() + "-" + x.getDate();
  if (key(d) === key(now)) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (key(d) === key(yesterday)) return "Yesterday";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

export function Conversation({ embedded = false }: { embedded?: boolean }) {
  const { w, p, act, busy } = useWork(),
    [filter, set] = useState("All"),
    [term, search] = useState(""),
    [input, write] = useState(""),
    [out, send] = useState(false),
    [channel, source] = useState<
      "Manual" | "WhatsApp" | "Gmail" | "Document" | "Transcript"
    >("Manual"),
    [ocrLang, setOcrLang] = useState("eng"),
    [chosen, pick] = useState(""),
    [loading, load] = useState(false),
    [limit, more] = useState(20),
    [quote, select] = useState({ mid: "", text: "" }),
    [manualTitle, setManualTitle] = useState("");
  const manualDialog = useRef<HTMLDialogElement>(null);
  const r = current(p).find((x) => x.id === chosen);
  const visibleMessages = p.messages.slice(-limit);
  const uniqueChannels = new Set(p.messages.map((m) => m.channel)).size;
  const reqs = current(p);
  const counts = {
    confirmed: reqs.filter((x) => x.status === "Confirmed").length,
    excluded: reqs.filter((x) => x.status === "Excluded").length,
    ambiguous: reqs.filter((x) => x.status === "Ambiguous").length,
    pending: reqs.filter((x) => x.review === "Pending").length,
  };
  const useQuestion = (text: string) => {
    send(true);
    write((prev) =>
      prev.trim()
        ? prev.includes(text)
          ? prev
          : prev.trim() + "\n" + text
        : text,
    );
  };
  const left = (
    <div className="stack">
      <input
        id="inbox-search"
        name="inboxSearch"
        aria-label="Search messages"
        placeholder="Search messages"
        onChange={(e) => search(e.target.value.toLowerCase())}
      />
      <select
        id="inbox-channel"
        name="inboxChannel"
        aria-label="Channel"
        onChange={(e) => set(e.target.value)}
      >
        {[
          "All",
          "Unread",
          "Gmail",
          "WhatsApp",
          "Manual",
          "Document",
          "Transcript",
          "Archived",
        ].map((t) => (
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
            className={"threadItem " + (x === p ? "chosen" : "")}
            key={x.id}
            href={"/inbox/" + x.id}
          >
            <span className="row spread" style={{ flexWrap: "nowrap" }}>
              <span className="clip">
                {x.unread ? (
                  <span className="unreadDot" aria-label="Unread">
                    •{" "}
                  </span>
                ) : null}
                {x.client}
              </span>
              <span className="badge">{x.messages.length}</span>
            </span>
            <small className="clip">
              {x.messages.at(-1)?.text || "No messages yet"}
            </small>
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
      {visibleMessages.map((m, idx) => {
        const heading = dayHeading(m.at);
        const prevHeading =
          idx > 0 ? dayHeading(visibleMessages[idx - 1].at) : "";
        return (
          <div key={m.id} className="stack" style={{ gap: 8 }}>
            {heading !== prevHeading && (
              <div className="dateGroup" role="separator">
                <span>{heading}</span>
              </div>
            )}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={"bubble " + (m.out ? "out" : "")}
              id={"m" + m.id}
              onMouseUp={() => {
                const text = window.getSelection()?.toString().trim();
                if (text && m.text.includes(text)) select({ mid: m.id, text });
              }}
            >
              <small>
                {m.out ? "You · recorded" : p.client} · {m.channel} ·{" "}
                {date(m.at)}
              </small>
              {r?.mid === m.id ? <Evidence r={r} /> : m.text}
            </motion.div>
          </div>
        );
      })}
      {quote.text && (
        <button
          type="button"
          onClick={() => {
            setManualTitle(quote.text.slice(0, 100));
            manualDialog.current?.showModal();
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
              openQuestions(p)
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
        id="inbox-message"
        name="inboxMessage"
        aria-label="Message"
        value={input}
        onChange={(e) => write(e.target.value)}
        placeholder={out ? "Draft a reply" : "Paste a client message…"}
      />
      <select
        id="inbox-source"
        name="inboxSource"
        aria-label="Message source"
        value={channel}
        onChange={(e) => source(e.target.value as typeof channel)}
      >
        {["Manual", "WhatsApp", "Gmail", "Document", "Transcript"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      {!out && (
        <div className="stack" style={{ gap: 8 }}>
          <label>
            OCR language (for scanned PDFs & images)
            <select
              value={ocrLang}
              onChange={(e) => setOcrLang(e.target.value)}
            >
              <option value="eng">English (eng)</option>
              <option value="tel+eng">Telugu + English (tel+eng)</option>
              <option value="hin+eng">Hindi + English (hin+eng)</option>
            </select>
          </label>
          <label>
            {loading ? "Reading…" : "Extract text from a file"}
            <input
              type="file"
              disabled={loading}
              accept=".txt,.pdf,.docx,.png,.jpg,.jpeg,.wav,.mp3,.ogg,.m4a,.webm"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                load(true);
                try {
                  const text = await (
                    await import("@/frontend/lib/files")
                  ).read(file, ocrLang);
                  write((prev) =>
                    prev.trim() ? prev.trim() + "\n\n" + text : text,
                  );
                  source(
                    file.type.startsWith("audio") ||
                      /\.(wav|mp3|ogg|m4a|webm)$/i.test(file.name)
                      ? "Transcript"
                      : "Document",
                  );
                } catch (err) {
                  toast.error((err as Error).message);
                } finally {
                  load(false);
                }
              }}
            />
          </label>
        </div>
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
      <div className="summaryGrid" aria-label="Conversation summary">
        <div>
          <strong>{p.messages.length}</strong>
          <small>Messages</small>
        </div>
        <div>
          <strong>{uniqueChannels}</strong>
          <small>Channels</small>
        </div>
        <div>
          <strong>{counts.confirmed}</strong>
          <small>Confirmed</small>
        </div>
        <div>
          <strong>{counts.excluded}</strong>
          <small>Excluded</small>
        </div>
        <div>
          <strong>{counts.ambiguous}</strong>
          <small>Ambiguous</small>
        </div>
        <div>
          <strong>{counts.pending}</strong>
          <small>Pending</small>
        </div>
      </div>
      <Link href={path(p, "scope")}>
        {(() => {
          const count = current(p).filter((r) => r.change).length;
          return count + " scope " + (count === 1 ? "change" : "changes") + " ↗";
        })()}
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
      <Questions onUse={useQuestion} inInbox />
    </div>
  );
  return (
    <>
      {embedded ? <h2>Conversations</h2> : <h1>Inbox</h1>}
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
      <dialog ref={manualDialog} aria-labelledby="manual-req-title">
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!manualTitle.trim()) return;
            await act({
              op: "manual",
              id: quote.mid,
              text: quote.text,
              name: manualTitle.trim(),
            });
            manualDialog.current?.close();
            select({ mid: "", text: "" });
          }}
        >
          <h3 id="manual-req-title">Create requirement from quote</h3>
          <blockquote className="evidence">“{quote.text}”</blockquote>
          <label>
            Requirement title
            <input
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              maxLength={120}
              required
            />
          </label>
          <div className="row spread">
            <Button type="submit" disabled={busy}>
              Add requirement
            </Button>
            <button
              type="button"
              onClick={() => manualDialog.current?.close()}
            >
              Cancel
            </button>
          </div>
        </form>
      </dialog>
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
    [term, set] = useState("");
  const trimmed = term.trim();
  const asksMissing = /missing|clarif/i.test(trimmed);
  const keywords =
    trimmed
      .toLowerCase()
      .match(/[a-z]{4,}/g)
      ?.map((x) => x.replace(/s$/, "")) || [];
  const matches = trimmed
    ? p.messages.filter((m) =>
        keywords.some((k) => m.text.toLowerCase().includes(k)),
      )
    : p.messages.slice(-5).reverse();
  const openQs = openQuestions(p);
  return (
    <div className="card stack">
      <h2>Project memory</h2>
      <small>Local evidence search · {p.name}</small>
      <input
        id="assistant-search"
        name="assistantSearch"
        aria-label="Ask about this project"
        placeholder="Search messages or ask about missing details…"
        value={term}
        onChange={(e) => set(e.target.value)}
      />
      <div className="actions">
        {["Menu", "Deadline", "Ordering", "Missing details"].map((chip) => (
          <button
            type="button"
            key={chip}
            onClick={() => set(chip)}
          >
            {chip}
          </button>
        ))}
        {trimmed && (
          <button type="button" onClick={() => set("")}>
            Clear
          </button>
        )}
      </div>
      {asksMissing && <Questions />}
      {!trimmed && (
        <small>Showing recent messages from {p.name}:</small>
      )}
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
      {!matches.length && !(asksMissing && openQs.length > 0) && (
        <p className="emptyNote">No matching messages for “{trimmed}”.</p>
      )}
    </div>
  );
}
