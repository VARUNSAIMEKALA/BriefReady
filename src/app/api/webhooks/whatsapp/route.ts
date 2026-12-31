import { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { admin, env, fail, ok, Failure } from "@/services/store";
export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  if (
    env.WHATSAPP_VERIFY_TOKEN &&
    q.get("hub.mode") === "subscribe" &&
    q.get("hub.verify_token") === env.WHATSAPP_VERIFY_TOKEN
  )
    return new Response(q.get("hub.challenge"));
  return new Response(null, { status: 403 });
}
export async function POST(req: NextRequest) {
  try {
    const raw = await req.text();
    if (
      !env.META_APP_SECRET ||
      !env.WHATSAPP_WORKSPACE_ID ||
      !env.WHATSAPP_PROJECT_ID ||
      !env.WHATSAPP_TEST_SENDER ||
      !env.WHATSAPP_PHONE_NUMBER_ID
    )
      throw new Failure("Configuration required", 503);
    const sig = Buffer.from(req.headers.get("x-hub-signature-256") || ""),
      expected = Buffer.from(
        "sha256=" +
          createHmac("sha256", env.META_APP_SECRET).update(raw).digest("hex"),
      );
    if (sig.length !== expected.length || !timingSafeEqual(sig, expected))
      throw new Failure("Forbidden", 403);
    for (const entry of JSON.parse(raw).entry || [])
      for (const { value } of entry.changes) {
        if (value.metadata?.phone_number_id !== env.WHATSAPP_PHONE_NUMBER_ID)
          continue;
        for (const m of [
          ...(value.messages || []),
          ...(value.statuses || []),
        ]) {
          if (!m.id || (m.from || m.recipient_id) !== env.WHATSAPP_TEST_SENDER)
            continue;
          const { error } = await admin()
            .from("processing_jobs")
            .upsert(
              {
                workspace_id: env.WHATSAPP_WORKSPACE_ID,
                external_id: m.id + ":" + (m.status || "in"),
                provider: "whatsapp",
                payload: { pid: env.WHATSAPP_PROJECT_ID, message: m },
              },
              {
                onConflict: "workspace_id,provider,external_id",
                ignoreDuplicates: true,
              },
            );
          if (error) throw error;
        }
      }
    return ok(true);
  } catch (e) {
    return fail(e);
  }
}
