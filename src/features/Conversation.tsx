import { useState, useEffect, useRef } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { motion } from "motion/react";
import { toast } from "sonner";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { date, path, useWork, values } from "@/lib/client";
import {
  current,
  dependencies,
  estimate,
  money,
  readiness,
  clarify,
  questions,
  prompts,
  Requirement,
} from "@/lib/engine";
function Evidence({ r }: { r: Requirement }) {
  const { p, w } = useWork(),
    m = p.messages.find((x) => x.id === r.mid);
  if (!m) return null;
  const index = m.text.indexOf(r.quote);
  return (
    <div className="evidence">
      <small>
        {m.channel} · {date(m.at, w.profile.timezone)} · {r.origin}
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
    const observer = new ResizeObserver(draw);
    observer.observe(root);
    observer.observe(target);
    window.addEventListener("scroll", draw, true);
    window.addEventListener("resize", draw);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", draw, true);
      window.removeEventListener("resize", draw);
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
            onClick={() => {
              const decision =
                a === "Accepted" && r.status === "Ambiguous"
                  ? prompt(
                      "Document the exact human decision. Leave unresolved if unsure.",
                    )
                  : "";
              if (decision !== null)
                act({ op: "review", id: r.id, text: a, fields: { decision } });
            }}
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
              max="100000"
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
  const { p } = useWork();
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
        {money(delta.total, p.currency)} · {delta.days} working days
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
  const list = (
    scope || ["Rejected", "Replaced", "Future"].includes(filter)
      ? p.req.filter((r) => !scope || r.change)
      : current(p)
  )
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
        {[
          "All",
          "Pending",
          "Accepted",
          "Rejected",
          "Replaced",
          "Future",
          "Clarify",
          "Negotiate",
          "Ambiguous",
          "Excluded",
        ].map((x) => (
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
            {r.inference && (
              <strong>Model inference · confirm explicitly</strong>
            )}
            {r.decision && <p>Decision · {r.decision}</p>}
            {r.effort && <p>Suggested effort · {r.effort}</p>}
            {r.question && <p>{r.question}</p>}
            {r.replaces && r.review !== "Rejected" && (
              <div className="stack">
                <strong>Revises an earlier decision</strong>
                <blockquote>
                  {p.req.find((x) => x.id === r.replaces)?.quote ||
                    p.req.find((x) => x.id === r.replaces)?.title}
                </blockquote>
              </div>
            )}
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
  const { p, act } = useWork();
  return (
    <div className="card stack">
      <h3>Clarification questions</h3>
      {clarify(p).map((q) => (
        <p key={q}>{q}</p>
      ))}
      {!clarify(p).length && <small>No new questions</small>}
      {questions(p)
        .filter((k) => !current(p).some((r) => r.key === k))
        .map((k) => (
          <button
            key={k}
            onClick={() => {
              const text = prompt(prompts[k] + " Record the agreed decision.");
              if (text) act({ op: "constraints", id: k, text });
            }}
          >
            Record decision · {prompts[k]}
          </button>
        ))}
      <Link href={"/inbox/" + p.id}>Review reply in inbox ↗</Link>
    </div>
  );
}
export function Conversation() {
  const { w, p, act, busy } = useWork(),
    [filter, set] = useState("All"),
    [term, search] = useState(""),
    [language, ocr] = useState("eng"),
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
        {[
          "All",
          "Unread",
          "Gmail",
          "WhatsApp",
          "Manual",
          "Document",
          "Transcript",
          "Client review",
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
                  x.messages.some((m) => m.channel === filter))),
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
          <option>Assisted follow-up</option>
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
            {m.out ? "You · " + (m.delivery || "recorded") : p.client} ·{" "}
            {m.channel} · {date(m.at, w.profile.timezone)}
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
              (existing) =>
                (existing ? existing + "\n" : "") +
                (clarify(p)
                  .slice(0, 3)

                  .join("\n") ||
                  "Thank you. I’ll review the brief and follow up."),
            );
          }}
        >
          Generate questions
        </button>
      </div>
      {w.profile.auto === "yes" && p.followup && p.mode !== "Manual" && (
        <button
          onClick={() => {
            send(true);
            write((v) =>
              v ? v + "\n" + p.followup!.message : p.followup!.message,
            );
          }}
        >
          Append scheduled follow-up ·{" "}
          {date(p.followup.due, w.profile.timezone)}
        </button>
      )}
      <textarea
        aria-label="Message"
        value={input}
        onChange={(e) => write(e.target.value)}
        placeholder={out ? "Draft a reply" : "Paste a client message…"}
      />
      {input.length > 30000 && (
        <p role="alert">
          Split this message into sections under 30,000 characters.
        </p>
      )}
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
          OCR language
          <select value={language} onChange={(e) => ocr(e.target.value)}>
            <option value="eng">English</option>
            <option value="tel+eng">Telugu + English</option>
            <option value="hin+eng">Hindi + English</option>
          </select>
        </label>
      )}
      {!out && (
        <label>
          {loading ? "Reading…" : "Extract text from a file"}
          <input
            type="file"
            disabled={loading}
            accept=".txt,.pdf,.docx,.png,.jpg,.jpeg,.wav,.mp3,.ogg,.webm,.m4a"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              load(true);
              try {
                const text = await (
                  await import("@/lib/files")
                ).read(file, language);
                write((v) => (v ? v + "\n" + text : text));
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
          disabled={busy || loading || !input.trim() || input.length > 30000}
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
      <small>
        Record reply saves a manual log only. Copy or open a draft to send
        yourself.
      </small>
      {out && input && (
        <SendOptions text={input} channel={channel} clear={() => write("")} />
      )}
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
  const { p, act, busy } = useWork(),
    [term, set] = useState("");
  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        act({ op: "ask", text: term });
      }}
    >
      <h2>Project assistant</h2>
      <label>
        Ask about {p.name}
        <input required value={term} onChange={(e) => set(e.target.value)} />
      </label>
      <Button disabled={busy || !term.trim()}>
        {busy ? "Checking evidence…" : "Ask assistant"}
      </Button>
      {p.answer && (
        <>
          <small>
            {p.answer.source} · {p.answer.query}
          </small>
          <article className="sheet">{p.answer.text}</article>
          {p.answer.citations.map((c, i) => (
            <Link href={"/inbox/" + p.id + "#m" + c.id} key={i}>
              “{c.quote}” ↗
            </Link>
          ))}
        </>
      )}
      {p.conversation
        ?.slice(0, -1)
        .reverse()
        .map((entry, i) => (
          <details key={i}>
            <summary>{entry.query}</summary>
            <p>{entry.text}</p>
            {entry.citations.map((c, k) => (
              <blockquote key={k}>{c.quote}</blockquote>
            ))}
          </details>
        ))}
      <Link href={path(p)}>Browse all evidence ↗</Link>
    </form>
  );
}
function SendOptions({
  text,
  channel,
  clear,
}: {
  text: string;
  channel: string;
  clear: () => void;
}) {
  const { w, p, act, busy } = useWork(),
    [now] = useState(Date.now),
    client = w.clients.find((c) => c.id === p.clientId);
  const last = p.messages.findLast(
    (m) => m.channel === channel && m.external && !m.out,
  );
  const canSendProvider =
    w.role === "owner" &&
    !w.local &&
    !p.archived &&
    !client?.archived &&
    Boolean(w.providers[channel]) &&
    (channel === "Gmail"
      ? p.gmail?.threads.includes(last?.thread || "") &&
        client?.email.toLowerCase() === last?.sender
      : client?.phone === last?.sender);
  const whatsappExpired =
    channel === "WhatsApp" &&
    last &&
    (last.invalidWindow || last.at > now || now - last.at >= 86400000);
  return (
    <div className="stack">
      <a
        href={
          "mailto:" +
          encodeURIComponent(client?.email || "") +
          "?body=" +
          encodeURIComponent(text)
        }
      >
        Open email draft ↗
      </a>
      {client?.phone && (
        <a
          href={
            "https://wa.me/" +
            client.phone +
            "?text=" +
            encodeURIComponent(text)
          }
          target="_blank"
          rel="noreferrer"
        >
          Open WhatsApp draft ↗
        </a>
      )}
      {last?.sender &&
        ["Gmail", "WhatsApp"].includes(channel) &&
        (canSendProvider && !whatsappExpired ? (
          <Button
            disabled={busy}
            onClick={async () => {
              if (
                confirm(
                  "Send this message to " +
                    last.sender +
                    " via " +
                    channel +
                    "?",
                ) &&
                (await act({
                  op: "send",
                  fields: { approved: "yes", recipient: last.sender! },
                  channel: channel as "Gmail" | "WhatsApp",
                  text,
                  id: last.id,
                }))
              )
                clear();
            }}
          >
            Send via {channel} to {last.sender}
          </Button>
        ) : (
          <small>
            {w.role !== "owner"
              ? "Only the workspace owner can send messages."
              : whatsappExpired
                ? "24-hour WhatsApp reply window closed. Use an approved Meta template or open a draft."
                : "Configure " + channel + " in Integrations to send directly."}
          </small>
        ))}
    </div>
  );
}
