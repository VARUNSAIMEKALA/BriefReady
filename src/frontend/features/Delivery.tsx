import { plainContent, richText } from "@/shared/content";
import { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { DndContext, useDraggable, useDroppable } from "@dnd-kit/core";
import { toast } from "sonner";
import Link from "next/link";
import { api, useWork, date, values, path } from "@/frontend/lib/client";
import { stages, Task } from "@/shared/engine";
import { Button } from "@/frontend/components/ui/button";
import { Exports } from "./Exports";
const kinds = [
  "Project Brief",
  "Software Requirements Specification",
  "Business Requirements Document",
  "Project Proposal",
  "Quotation",
  "Development Roadmap",
  "User Stories",
  "Acceptance Criteria",
  "Test Cases",
  "Functional Requirements",
  "Non-Functional Requirements",
  "Scope Agreement Draft",
  "Change Request Report",
  "Meeting Summary",
];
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
    text.trim() === p.doc && JSON.stringify(rich) === JSON.stringify(p.rich);
  useEffect(() => {
    if (!text.trim() || saved || busy) return;
    const timer = setTimeout(
      () => act({ op: "document", text, name, rich }),
      1800,
    );
    return () => clearTimeout(timer);
  }, [text, saved, rich, name, busy, act]);
  return (
    <>
      <div className="row spread">
        <select
          aria-label="Document type"
          value={name}
          onChange={(e) => set(e.target.value)}
        >
          {kinds.map((x) => (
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
        <small>
          Draft v{p.version} · {saved ? "Saved" : "Unsaved"} · Paragraphs and
          basic formatting autosave. Exports use plain text.
        </small>
        <div className="actions">
          <button onClick={() => editor?.chain().focus().toggleBold().run()}>
            Bold
          </button>
          <button onClick={() => editor?.chain().focus().toggleItalic().run()}>
            Italic
          </button>
          <button onClick={() => editor?.chain().focus().undo().run()}>
            Undo
          </button>
          <button onClick={() => show(!preview)}>
            {preview ? "Edit" : "Preview"}
          </button>
        </div>
        {preview ? (
          <article className="sheet">{text}</article>
        ) : (
          <EditorContent editor={editor} />
        )}
        <Exports text={text} />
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
    });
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
      </small>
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
            act({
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
function Lane({ stage }: { stage: string }) {
  const { p } = useWork(),
    { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div ref={setNodeRef} className={"stack lane " + (isOver ? "chosen" : "")}>
      <h3>{stage}</h3>
      {p.tasks
        .filter((t) => t.stage === stage)
        .map((t) => (
          <Ticket key={t.id} t={t} />
        ))}
    </div>
  );
}
export default function Delivery({ tab }: { tab: string }) {
  const { p, act, busy } = useWork(),
    [list, set] = useState(false);
  if (tab === "documents") return <Editor />;
  if (tab === "tasks")
    return (
      <>
        <div className="row">
          <Button onClick={() => act({ op: "tasks" })}>Generate tasks</Button>
          <button onClick={() => set(!list)}>{list ? "Board" : "List"}</button>
        </div>
        <small>Only approved deliverables are included.</small>
        <DndContext
          onDragEnd={({ active, over }) => {
            if (over)
              act({
                op: "task",
                id: String(active.id),
                stage: String(over.id),
              });
          }}
        >
          <div className={list ? "stack" : "board"}>
            {stages.map((s) => (
              <Lane key={s} stage={s} />
            ))}
          </div>
        </DndContext>
      </>
    );
  return (
    <>
      <h2>Client approvals</h2>
      <small>
        Check the draft against the current scope before sharing. Links expire
        after seven days.
      </small>
      <article className="card sheet">
        {p.doc || "A draft will be generated from reviewed decisions."}
      </article>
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
            <article className="sheet">{a.doc}</article>
          </details>
          {a.state === "Approved" && (
            <Link href={path(p, "tasks")}>Plan tasks ↗</Link>
          )}
        </div>
      ))}
    </>
  );
}
