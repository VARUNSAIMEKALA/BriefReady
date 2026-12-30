import { jsonBody } from "@/services/store";
import { NextRequest } from "next/server";
import { z } from "zod";
import { check, identity, load, Failure, fail } from "@/services/store";
import { render } from "@/services/render";
export async function POST(req: NextRequest) {
  try {
    check(req);
    const { pid, token, format } = z
      .strictObject({
        pid: z.uuid().optional(),
        token: z
          .string()
          .regex(/^(?:[a-f0-9]{64}|[a-f0-9-]{36})\.[a-f0-9]{64}$/)
          .optional(),
        format: z.enum(["PDF", "DOCX"]),
      })
      .parse(await jsonBody(req));
    if (!!token === !!pid) throw new Failure("Choose a saved document");
    const w = await load(
      token ? token.split(".")[0] : (await identity(req)).id,
      false,
      "",
      false,
    );
    const p = w.projects.find((p) =>
      token ? p.links.some((a) => a.token === token) : p.id === pid,
    );
    const a = p?.links.find((a) => a.token === token);
    if (
      !p ||
      (token &&
        (!a ||
          a.expires <= Date.now() ||
          (a.state === "Pending" && a.version !== p.version)))
    )
      throw new Failure("Document unavailable", 404);
    const draft = a || p;
    if (!draft.doc) throw new Failure("Empty document");
    return new Response(
      new Uint8Array(
        await render(draft.doc, a?.state || "Draft", format, draft.rich),
      ),
      {
        headers: {
          "Cache-Control": "private, no-store",
          "Content-Type":
            format === "PDF"
              ? "application/pdf"
              : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        },
      },
    );
  } catch (e) {
    return fail(e);
  }
}
