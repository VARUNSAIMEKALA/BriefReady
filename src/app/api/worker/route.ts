import { NextRequest } from "next/server";
import {
  admin,
  env,
  fail,
  ok,
  load,
  save,
  safeEqual,
} from "@/backend/services/store";
import { ingest, record } from "@/shared/engine";
import { analyse } from "@/backend/services/ai";
import { media } from "@/backend/services/connectors";

export async function POST(req: NextRequest) {
  if (
    !env.CRON_SECRET ||
    !safeEqual(req.headers.get("authorization") || "", "Bearer " + env.CRON_SECRET)
  )
    return new Response(null, { status: 403 });
  try {
    const jobs = () => admin().from("processing_jobs");
    const { data, error } = await jobs()
      .select("*")
      .eq("status", "queued")
      .lt("attempts", 3)
      .order("created_at")
      .limit(3);
    if (error) throw error;
    let completed = 0;
    for (const job of data || []) {
      const { data: claimed } = await jobs()
        .update({ status: "running", attempts: job.attempts + 1 })
        .eq("id", job.id)
        .eq("status", "queued")
        .select("id");
      if (!claimed?.length) continue;
      try {
        const w = await load(job.workspace_id),
          p = w.projects.find((x) => x.id === job.payload.pid),
          m = job.payload.message;
        if (!p) throw Error("Project not found");
        if (m.status) record(w, p, "WhatsApp delivery · " + m.status, false);
        else if (!p.messages.some((x) => x.external === job.external_id)) {
          let text = m.text?.body;
          if (m.audio && env.LOCAL_TRANSCRIPTION_URL) {
            const res = await fetch(env.LOCAL_TRANSCRIPTION_URL, {
              method: "POST",
              signal: AbortSignal.timeout(45000),
              body: await media(m.audio.id),
            });
            if (res.ok) text = (await res.json()).text;
          }
          if (text)
            ingest(
              w,
              p,
              text,
              "WhatsApp",
              false,
              job.external_id,
              await analyse(w, p, text),
            );
          else
            record(
              w,
              p,
              "WhatsApp " + m.type + " · manual review required",
              false,
            );
        }
        await save(job.workspace_id, w);
        await jobs()
          .update({ status: "done", payload: {} })
          .eq("id", job.id)
          .eq("status", "running")
          .eq("attempts", job.attempts + 1);
        completed++;
      } catch {
        await jobs()
          .update({ status: job.attempts >= 2 ? "failed" : "queued" })
          .eq("id", job.id)
          .eq("status", "running")
          .eq("attempts", job.attempts + 1);
      }
    }
    return ok({ completed });
  } catch (e) {
    return fail(e);
  }
}
