import { canonicalJson, plainContent, richText } from "@/shared/content";
import { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { DndContext, useDraggable, useDroppable } from "@dnd-kit/core";
import { Printer } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { api, useWork, date, values, path } from "@/frontend/lib/client";
import { DOCUMENT_KINDS, included, stages, Task } from "@/shared/engine";
import { Button } from "@/frontend/components/ui/button";
import { Exports, Preview } from "./Exports";

function Editor() {
  const { p, act, busy } = useWork(),
    [name, set] = useState(p.kind),
    [text, change] = useState(p.doc),
    [preview, show] = useState(false),
    [rich, format] = useState(p.rich);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit],
    content: p.rich || plainContent(p.doc),
    onUpdate: ({ editor }) => {
      change(editor.getText({ blockSeparator: "\n" }));
      format(richText.safeParse(editor.getJSON()).data);
    },
  });
  const saved =
    text.trim() === p.doc &&
    canonicalJson(rich ?? null) === canonicalJson(p.rich ?? null);
  useEffect(() => {
    if (!text.trim() || saved || busy) return;
    const timer = setTimeout(
      () => act({ op: "document", text, name, rich }),
      1800,
    );
    return () => clearTimeout(timer);
  }, [text, saved, rich, name, busy, act]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;
  const insertSection = (heading: string, body: string) => {
    if (!editor) return;
    editor
      .chain()
      .focus("end")
      .insertContent([
        { type: "paragraph", content: [{ type: "text", text: heading }] },
        { type: "paragraph", content: [{ type: "text", text: body }] },
      ])
      .run();
  };

  return (
    <>
      <div className="row spread">
        <select
          id="document-type"
          name="documentType"
          aria-label="Document type"
          value={name}
          onChange={(e) => set(e.target.value)}
        >
          {DOCUMENT_KINDS.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <Button
          disabled={busy}
          onClick={async () => {
            const w = await act({ op: "generate", name });
            const doc = w?.projects.find((x) => x.id === p.id)?.doc;
            if (doc) {
              change(doc);
              format(undefined);
              editor?.commands.setContent(plainContent(doc), {
                emitUpdate: false,
              });
            }
          }}
        >
          Generate document
        </Button>
      </div>
      <div className="card stack">
        <div className="row spread">
          <small>
            {!p.doc && !text.trim()
              ? "No draft generated yet · click Generate document to begin."
              : "Draft v" +
                p.version +
                " · " +
                (saved ? "Saved" : "Unsaved") +
                " · " +
                wordCount +
                " words · " +
                charCount +
                " chars"}
          </small>
          <button
            type="button"
            className="btn secondary"
            onClick={() => window.print()}
          >
            <Printer size={14} aria-hidden="true" /> Print
          </button>
        </div>
        <div className="actions">
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            Bold
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            Italic
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            Underline
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          >
            Strike
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleCode().run()}
          >
            Code
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().undo().run()}
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().redo().run()}
          >
            Redo
          </button>
          <button type="button" onClick={() => show(!preview)}>
            {preview ? "Edit" : "Preview"}
          </button>
        </div>
        {!preview && (
          <div className="actions quickInsert">
            <small>Insert section:</small>
            <button
              type="button"
              onClick={() =>
                insertSection(
                  "Scope summary",
                  "Deliverables confirmed with " + p.client + ".",
                )
              }
            >
              Scope summary
            </button>
            <button
              type="button"
              onClick={() =>
                insertSection(
                  "Exclusions",
                  "Items explicitly outside this phase.",
                )
              }
            >
              Exclusions
            </button>
            <button
              type="button"
              onClick={() =>
                insertSection(
                  "To Be Confirmed",
                  "Pending client answers and external assets.",
                )
              }
            >
              To Be Confirmed
            </button>
          </div>
        )}
        {preview ? (
          <Preview text={text} rich={rich} />
        ) : (
          <EditorContent editor={editor} />
        )}
        <Exports text={text} rich={rich} name={p.name + "-" + name} />
        {saved && text ? (
          <Link href={path(p, "approvals")}>Continue to approvals →</Link>
        ) : (
          <Button
            disabled={busy || !text}
            onClick={() => act({ op: "document", name, text, rich })}
          >
            Save draft
          </Button>
        )}
      </div>
    </>
  );
}

function Ticket({ t }: { t: Task }) {
  const { act, p } = useWork(),
    { attributes, listeners, setNodeRef, transform } = useDraggable({
      id: t.id,
    }),
    [now] = useState(Date.now);
  const overdue =
    t.due &&
    t.stage !== "Completed" &&
    new Date(t.due + "T23:59:59").getTime() < now;
  return (
    <div
      className="card stack"
      ref={setNodeRef}
      style={
        transform
          ? {
              position: "relative",
              zIndex: 3,
              transform:
                "translate(" + transform.x + "px," + transform.y + "px)",
            }
          : {}
      }
    >
      <button {...listeners} {...attributes}>
        ⠿ {t.title}
      </button>
      <small>
        R{p.req.findIndex((r) => r.id === t.rid) + 1} ·{" "}
        {t.owner || "Unassigned"}
        {t.due ? " · Due " + t.due : ""}
      </small>
      {overdue && <span className="badge overdueBadge">Overdue</span>}
      <select
        aria-label={"Stage for " + t.title}
        value={t.stage}
        onChange={(e) => act({ op: "task", id: t.id, stage: e.target.value })}
      >
        {stages.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <details>
        <summary>Details</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void act({
              op: "task",
              id: t.id,
              stage: t.stage,
              fields: values(e.currentTarget),
            });
          }}
        >
          <label>
            Owner
            <input name="owner" defaultValue={t.owner} />
          </label>
          <label>
            Due
            <input type="date" name="due" defaultValue={t.due} />
          </label>
          <label>
            Acceptance
            <textarea name="criteria" defaultValue={t.criteria} />
          </label>
          <Button>Save</Button>
        </form>
      </details>
    </div>
  );
}

function Lane({ stage, tasks }: { stage: string; tasks: Task[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div ref={setNodeRef} className={"stack lane " + (isOver ? "chosen" : "")}>
      <h3>
        {stage} <small style={{ display: "inline" }}>({tasks.length})</small>
      </h3>
      {tasks.map((t) => (
        <Ticket key={t.id} t={t} />
      ))}
    </div>
  );
}

export default function Delivery({ tab }: { tab: string }) {
  const { p, act, busy } = useWork(),
    [list, set] = useState(false),
    [term, setTerm] = useState(""),
    [stageFilter, setStageFilter] = useState("All");
  if (tab === "documents") return <Editor />;
  if (tab === "tasks") {
    const hasApproval = p.links.some((l) => l.state === "Approved");
    const completed = p.tasks.filter((t) => t.stage === "Completed").length;
    const total = p.tasks.length;
    const pct = total ? Math.round((completed / total) * 100) : 0;
    const q = term.trim().toLowerCase();
    const filtered = p.tasks.filter(
      (t) =>
        (stageFilter === "All" || t.stage === stageFilter) &&
        (!q || (t.title + " " + t.owner).toLowerCase().includes(q)),
    );
    return (
      <>
        <div className="row spread">
          <div className="row">
            <Button onClick={() => act({ op: "tasks" })}>Generate tasks</Button>
            <button
              type="button"
              className="plainBtn"
              onClick={() => set(!list)}
            >
              {list ? "Board" : "List"}
            </button>
          </div>
          <small>
            {completed} / {total} completed ({pct}%)
          </small>
        </div>
        <div className="progressBar" aria-label="Task completion">
          <span style={{ width: pct + "%" }} />
        </div>
        <div className="row">
          <input
            id="task-search"
            name="taskSearch"
            style={{ flex: 1, minWidth: 200 }}
            aria-label="Search tasks"
            placeholder="Search tasks or owner"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
          <select
            id="task-stage-filter"
            name="taskStageFilter"
            style={{ width: "auto" }}
            aria-label="Filter stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
          >
            <option>All</option>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <small>Only approved deliverables are included.</small>
        {!total && !hasApproval && (
          <div className="card stack">
            <p>
              No approved scope yet. Share and approve a proposal before
              generating delivery tasks.
            </p>
            <Link href={path(p, "approvals")}>Open approvals ↗</Link>
          </div>
        )}
        <DndContext
          onDragEnd={({ active, over }) => {
            if (over)
              void act({
                op: "task",
                id: String(active.id),
                stage: String(over.id),
              });
          }}
        >
          <div className={list ? "stack" : "board"}>
            {stages
              .filter((s) => stageFilter === "All" || s === stageFilter)
              .map((s) => (
                <Lane
                  key={s}
                  stage={s}
                  tasks={filtered.filter((t) => t.stage === s)}
                />
              ))}
          </div>
        </DndContext>
      </>
    );
  }
  const hasIncluded = included(p).length > 0;
  const docStale =
    Boolean(p.doc) &&
    !["Document generated", "Document saved"].includes(
      p.history.at(-1)?.label || "",
    );
  const isLocal =
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname);
  return (
    <>
      <h2>Client approvals</h2>
      <small>
        Check the draft against the current scope before sharing. Links expire
        after seven days.
      </small>
      {(!hasIncluded || docStale) && (
        <div className="authAlert" role="status">
          {!hasIncluded
            ? "Accept at least one requirement before creating a client approval link."
            : "Scope changed after the last draft. Regenerate or save the document before sharing."}
        </div>
      )}
      {isLocal && (
        <small>
          Note: links generated on {window.location.hostname} only open on this
          computer until you deploy BriefReady to a public HTTPS URL.
        </small>
      )}
      <div className="card">
        {p.doc ? (
          <Preview text={p.doc} rich={p.rich} />
        ) : (
          "A draft will be generated from reviewed decisions."
        )}
      </div>
      <Button disabled={busy} onClick={() => act({ op: "share" })}>
        Create approval link
      </Button>
      {p.links.map((a) => (
        <div key={a.token} className="card stack">
          <h3>
            Version {a.version} · {a.state}
          </h3>
          <small>
            {a.time
              ? date(a.time)
              : a.version !== p.version
                ? "Outdated"
                : a.expires
                  ? "Expires " + date(a.expires)
                  : "Revoked"}
          </small>
          {a.comment}
          {a.asset && (
            <button
              onClick={async () => {
                try {
                  const url = await api<string>({ id: a.token }, "assets");
                  location.assign(url);
                } catch {
                  toast.error("Download unavailable");
                }
              }}
            >
              Download client asset
            </button>
          )}
          {a.expires > 0 && (
            <div className="actions">
              <Link href={"/review/" + a.token}>Open client review ↗</Link>
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(location.origin + "/review/" + a.token)
                    .then(() => toast.success("Copied"))
                    .catch(() => toast.error("Copy unavailable"))
                }
              >
                Copy link
              </button>
              <button onClick={() => act({ op: "revoke", id: a.token })}>
                Revoke
              </button>
            </div>
          )}
          <details>
            <summary>Snapshot</summary>
            <Preview text={a.doc} rich={a.rich} />
          </details>
          {a.state === "Approved" && (
            <Link href={path(p, "tasks")}>Plan tasks ↗</Link>
          )}
        </div>
      ))}
    </>
  );
}
