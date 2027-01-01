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
    await jobs()
      .update({ status: "queued", last_error: "Lease expired" })
      .eq("status", "running")
      .lt("started_at", new Date(Date.now() - 300000).toISOString())
      .lt("attempts", 3);
    await jobs()
      .update({ status: "failed", last_error: "Retry limit reached" })
      .eq("status", "running")
      .lt("started_at", new Date(Date.now() - 300000).toISOString())
      .gte("attempts", 3);
    const { data, error } = await jobs()
      .select("*")
      .lte("available_at", new Date().toISOString())
      .eq("status", "queued")
      .lt("attempts", 3)
      .order("created_at")
      .limit(3);
    if (error) throw error;
    let completed = 0;
    for (const job of data || []) {
      const { data: claimed } = await jobs()
        .update({
          status: "running",
          started_at: new Date().toISOString(),
          attempts: job.attempts + 1,
        })
        .eq("id", job.id)
        .eq("status", "queued")
        .select("id");
      if (!claimed?.length) continue;
      try {
        const w = await load(job.workspace_id),
          p = w.projects.find((x) => x.id === job.payload.pid),
          m = job.payload.message;
        if (!p || !m) throw Error("Project or message not found");
        const processed = p.processedJobs || [];
        const alreadyHandled =
          Boolean(job.external_id) && processed.includes(job.external_id);
        let changed = false;
        if (m.status) {
          if (!alreadyHandled) {
            record(w, p, "WhatsApp delivery · " + m.status, false);
            changed = true;
          }
        } else if (
          !alreadyHandled &&
          !p.messages.some((x) => x.external === job.external_id)
        ) {
          let text = m.text?.body;
          if (m.audio && env.LOCAL_TRANSCRIPTION_URL) {
            const res = await fetch(env.LOCAL_TRANSCRIPTION_URL, {
              method: "POST",
              signal: AbortSignal.timeout(45000),
              body: await media(m.audio.id),
            });
            if (res.ok) text = (await res.json()).text;
          }
          if (text) {
            const ts = Number(m.timestamp) * 1000;
            ingest(
              w,
              p,
              text,
              "WhatsApp",
              false,
              job.external_id,
              await analyse(w, p, text),
            );
            if (Number.isFinite(ts) && ts > 0) p.messages.at(-1)!.at = ts;
          } else
            record(
              w,
              p,
              "WhatsApp " + m.type + " · manual review required",
              false,
            );
          changed = true;
        }
        if (job.external_id && !alreadyHandled) {
          p.processedJobs = [...processed, job.external_id].slice(-200);
          changed = true;
        }
        if (changed) await save(job.workspace_id, w);
        await jobs()
          .update({ status: "done", payload: {}, last_error: null })
          .eq("id", job.id)
          .eq("status", "running")
          .eq("attempts", job.attempts + 1);
        completed++;
      } catch {
        await jobs()
          .update({
            last_error: "Processing failed · check provider and project",
            available_at: new Date(
              Date.now() + 30000 * 2 ** job.attempts,
            ).toISOString(),
            status: job.attempts >= 2 ? "failed" : "queued",
          })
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
