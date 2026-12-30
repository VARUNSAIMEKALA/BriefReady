import { useState } from "react";
import { toast } from "sonner";
import { download } from "@/lib/client";
export function Exports({
  text,
  label = "Draft",
  pid,
  token,
  name,
}: {
  text: string;
  label?: string;
  pid?: string;
  token?: string;
  name: string;
}) {
  const [busy, set] = useState(false);
  const filename = name.replace(/[^\p{L}\p{M}\d_-]+/gu, "-");
  return (
    <div className="actions">
      {["PDF", "DOCX", "Markdown", "Copy"].map((x) => (
        <button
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
                  new Blob(["# " + label + "\n\n" + text]),
                  filename + ".md",
                );
                return;
              }
              const res = await fetch("/api/export", {
                method: "POST",
                headers: {
                  ...(pid && sessionStorage.team
                    ? { "x-workspace": sessionStorage.team }
                    : {}),
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ pid, token, format: x }),
              });
              if (!res.ok) throw Error();
              download(await res.blob(), filename + "." + x.toLowerCase());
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
export function Preview({
  text,
  rich,
}: {
  text: string;
  rich?: import("@/lib/content").Content;
}) {
  return (
    <article className="sheet">
      {rich
        ? rich.content.map((p, i) => (
            <p key={i}>
              {p.content?.map((t, k) => {
                const marks = t.marks?.map((m) => m.type) || [];
                return (
                  <span
                    key={k}
                    style={{
                      fontWeight: marks.includes("bold") ? 700 : 400,
                      fontStyle: marks.includes("italic") ? "italic" : "normal",
                      textDecoration: [
                        marks.includes("underline") ? "underline" : "",
                        marks.includes("strike") ? "line-through" : "",
                      ].join(" "),
                      fontFamily: marks.includes("code")
                        ? "monospace"
                        : undefined,
                    }}
                  >
                    {t.text}
                  </span>
                );
              }) || <br />}
            </p>
          ))
        : text}
    </article>
  );
}
