import { useState } from "react";
import { toast } from "sonner";
import { download } from "@/frontend/lib/client";
export function Exports({
  text,
  label = "Draft",
}: {
  text: string;
  label?: string;
}) {
  const [busy, set] = useState(false);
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
                  "BriefReady.md",
                );
                return;
              }
              const res = await fetch("/api/export", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, label, format: x }),
              });
              if (!res.ok) throw Error();
              download(await res.blob(), "BriefReady." + x.toLowerCase());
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
