import { useState } from "react";
import { toast } from "sonner";
import { Content, plainContent } from "@/shared/content";
import { download } from "@/frontend/lib/client";

function safeFilename(raw: string) {
  return (
    raw
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "BriefReady"
  );
}

export function Preview({ text, rich }: { text: string; rich?: Content }) {
  const doc = rich || plainContent(text);
  return (
    <article className="sheet richPreview">
      {doc.content.map((para, i) => (
        <p key={i}>
          {para.content?.length
            ? para.content.map((run, k) => {
                const marks = run.marks?.map((m) => m.type) || [];
                let node: React.ReactNode = run.text;
                if (marks.includes("code")) node = <code>{node}</code>;
                if (marks.includes("bold")) node = <strong>{node}</strong>;
                if (marks.includes("italic")) node = <em>{node}</em>;
                if (marks.includes("underline")) node = <u>{node}</u>;
                if (marks.includes("strike")) node = <s>{node}</s>;
                return <span key={k}>{node}</span>;
              })
            : "\u00a0"}
        </p>
      ))}
    </article>
  );
}

export function Exports({
  text,
  label = "Draft",
  rich,
  name,
}: {
  text: string;
  label?: string;
  rich?: Content;
  name?: string;
}) {
  const [busy, set] = useState(false);
  const base = safeFilename(name || "BriefReady");
  return (
    <div className="actions">
      {["PDF", "DOCX", "Markdown", "Copy"].map((x) => (
        <button
          type="button"
          disabled={busy || !text}
          key={x}
          onClick={async () => {
            set(true);
            try {
              if (x === "Copy") {
                await navigator.clipboard.writeText(text);
                toast.success("Copied");
                return;
              }
              if (x === "Markdown") {
                download(
                  new Blob(["# " + label + "\n\n" + text], {
                    type: "text/markdown",
                  }),
                  base + ".md",
                );
                return;
              }
              const res = await fetch("/api/export", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, label, format: x, rich }),
              });
              if (!res.ok) throw Error();
              download(await res.blob(), base + "." + x.toLowerCase());
            } catch {
              toast.error("Export failed. Retry or use Markdown.");
            } finally {
              set(false);
            }
          }}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
