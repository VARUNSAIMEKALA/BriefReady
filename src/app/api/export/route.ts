import { NextRequest } from "next/server";
import { z } from "zod";
import { check, fail } from "@/services/store";
import { render } from "@/services/render";
export async function POST(req: NextRequest) {
  try {
    check(req);
    const { text, label, format } = z
      .object({
        text: z.string().min(1).max(30000),
        label: z.enum(["Draft", "Approved", "Pending", "Changes requested"]),
        format: z.enum(["PDF", "DOCX"]),
      })
      .parse(await req.json());
    return new Response(new Uint8Array(await render(text, label, format)), {
      headers: {
        "Content-Type":
          format === "PDF"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      },
    });
  } catch (e) {
    return fail(e);
  }
}
