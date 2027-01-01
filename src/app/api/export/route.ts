import { NextRequest } from "next/server";
import { z } from "zod";
import { check, fail, jsonBody } from "@/backend/services/store";
import { render } from "@/backend/services/render";
import { richText } from "@/shared/content";

export async function POST(req: NextRequest) {
  try {
    check(req);
    const { text, label, format, rich } = z
      .object({
        text: z.string().min(1).max(30000),
        label: z.enum(["Draft", "Approved", "Pending", "Changes requested"]),
        format: z.enum(["PDF", "DOCX"]),
        rich: richText.optional(),
      })
      .parse(await jsonBody(req));
    return new Response(
      new Uint8Array(await render(text, label, format, rich)),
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
