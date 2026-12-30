import { canonicalJson, plainContent, richText } from "@/lib/content";
import { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { DndContext, useDraggable, useDroppable } from "@dnd-kit/core";
import { toast } from "sonner";
import Link from "next/link";
import { api, useWork, date, values, path } from "@/lib/client";
import { DOCUMENT_KINDS, stages, blockers, Task } from "@/lib/engine";
import { Button } from "@/components/ui/button";
import { Exports, Preview } from "./Exports";
const kinds = DOCUMENT_KINDS;
function Editor() {
  const { p, act, busy, w } = useWork(),
    [name, set] = useState(p.kind),
    [ai, setAI] = useState(false),
    [failed, fail] = useState(false),
    [initial] = useState(p.documentId),
    [base, track] = useState(p.version),
    [text, change] = useState(p.doc),
    [preview, show] = useState(false),
    [rich, format] = useState(p.rich);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        bulletList: false,
        orderedList: false,
        listItem: false,
        blockquote: false,
        heading: false,
        horizontalRule: false,
        codeBlock: false,
        link: false,
        hardBreak: false,
      }),
    ],
    content: p.rich || plainContent(p.doc),
    onUpdate: ({ editor }) => {
      change(editor.getText({ blockSeparator: "\n" }));
      format(richText.safeParse(editor.getJSON()).data);
    },
  });
  const saved =
    text.trim() === p.doc &&
    canonicalJson(rich ?? plainContent(text.trim())) ===
      canonicalJson(p.rich ?? plainContent(p.doc));
  const conflict = base !== p.version || initial !== p.documentId;
  async function save() {
    const next = await act({
      op: "document",
      id: p.documentId,
      name: p.kind,
      text,
      rich,
    });
    if (!next) fail(true);
    else {
      track(next.projects.find((x) => x.id === p.id)!.version);
      fail(false);
    }
  }
  useEffect(() => {
    if (saved || conflict || failed || busy) return;
    const timer = setTimeout(save, 1400);
    return () => clearTimeout(timer);
  });
  useEffect(() => {
    if (saved) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    const navigate = (e: MouseEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest("a") &&
        !confirm("Leave and discard unsaved edits?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", guard);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", guard);
      document.removeEventListener("click", navigate, true);
    };
  }, [saved]);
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
        <label>
          <input
            type="checkbox"
            checked={ai}
            onChange={(e) => setAI(e.target.checked)}
          />{" "}
          Use configured AI
        </label>
        <Button
          disabled={busy || !saved}
          onClick={() =>
            act({ op: "generate", name, fields: { ai: ai ? "yes" : "no" } })
          }
        >
          Generate document
        </Button>
      </div>
      <div className="card stack">
        <details>
          <summary>Document library · {p.documents.length} versions</summary>
          {p.documents
            .slice()
            .reverse()
            .map((d) => (
              <button
                className="item"
                key={d.id + d.version}
                disabled={busy || !saved}
                onClick={() =>
                  act({ op: "openDocument", id: d.id, hours: d.version })
                }
              >
                {d.kind} · {d.id.slice(0, 6)} · v{d.version} ·{" "}
                {date(d.at, w.profile.timezone)}
              </button>
            ))}
        </details>
        <small role="status">
          {p.kind} · Project v{p.version} ·{" "}
          {saved
            ? "Saved"
            : failed
              ? "Save failed. Retry or copy your edits."
              : conflict
                ? "Project changed. Copy your edits before reloading."
                : "Unsaved"}{" "}
          · {p.docSource || "Manual draft"}
        </small>
        <div className="actions">
          <button onClick={() => editor?.chain().focus().toggleBold().run()}>
            Bold
          </button>
          <button onClick={() => editor?.chain().focus().toggleItalic().run()}>
            Italic
          </button>
          <button
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            Underline
          </button>
          <button onClick={() => editor?.chain().focus().toggleStrike().run()}>
            Strike
          </button>
          <button onClick={() => editor?.chain().focus().toggleCode().run()}>
            Code
          </button>
          <button onClick={() => editor?.chain().focus().undo().run()}>
            Undo
          </button>
          <button onClick={() => editor?.chain().focus().redo().run()}>
            Redo
          </button>
          <button onClick={() => show(!preview)}>
            {preview ? "Edit" : "Preview"}
          </button>
        </div>
        {preview ? (
          <Preview text={text} rich={rich} />
        ) : (
          <EditorContent editor={editor} />
        )}
        {saved && text && (
          <>
            <Exports
              text={text}
              pid={p.id}
              name={p.name + "-" + p.kind + "-v" + p.version}
            />
            <Link href={path(p, "approvals")}>Continue to approvals →</Link>
          </>
        )}
        <Button disabled={busy || (!saved && conflict)} onClick={save}>
          {saved ? "Save as new version" : "Save draft"}
        </Button>
        {!saved && (
          <button
            onClick={() =>
              navigator.clipboard
                .writeText(text)
                .then(() => toast.success("Copied"))
                .catch(() => toast.error("Copy unavailable"))
            }
          >
            Copy unsaved text
          </button>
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
  const { p, act, busy, w } = useWork(),
    [list, set] = useState(false);
  if (tab === "documents")
    return (
      <Editor
        key={
          p.documentId +
          String(
            p.history.findLast(
              (h) => h.label === "Restored document for review",
            )?.version,
          )
        }
      />
    );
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
      <Preview
        text={p.doc || "A draft will be generated from reviewed decisions."}
        rich={p.rich}
      />
      <small>
        {w.baseUrl || "Using current origin"}
        {!w.baseUrl ||
        /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(w.baseUrl)
          ? " · Localhost links only work on this machine."
          : ""}
      </small>
      {blockers(p).length > 0 && (
        <details open>
          <summary>Resolve before sign-off</summary>
          {blockers(p).map((reason, i) => (
            <p key={i}>{reason}</p>
          ))}
        </details>
      )}
      <Button
        disabled={busy || !["owner", "admin"].includes(w.role || "")}
        onClick={() => act({ op: "share", fields: { review: "draft" } })}
      >
        Request draft feedback
      </Button>
      <Button
        disabled={
          busy ||
          !!blockers(p).length ||
          !["owner", "admin"].includes(w.role || "")
        }
        onClick={() => act({ op: "share" })}
      >
        Create approval link
      </Button>
      {p.links.map((a) => (
        <div key={a.token} className="card stack">
          <h3>
            Version {a.version} · {a.state}{" "}
            {a.draftOnly ? "· Feedback only" : ""}
          </h3>
          <small>
            {a.time
              ? date(a.time, w.profile.timezone)
              : a.version !== p.version
                ? "Outdated"
                : a.expires
                  ? "Expires " + date(a.expires, w.profile.timezone)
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
          {a.expires > 0 && !a.token.startsWith("private-") && (
            <div className="actions">
              <Link href={"/review/" + a.token}>Open client review ↗</Link>
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(
                      (w.baseUrl || location.origin).replace(/\/$/, "") +
                        "/review/" +
                        a.token,
                    )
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
