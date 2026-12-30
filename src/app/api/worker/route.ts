import { NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { admin, env, fail, ok, load, save } from "@/services/store";
import { ingest, record } from "@/lib/engine";
import { analyse } from "@/services/ai";
import { media } from "@/services/connectors";
function authorized(req: NextRequest) {
  if (!env.CRON_SECRET) return false;
  const given = createHash("sha256")
    .update(req.headers.get("authorization") || "")
    .digest();
  const expected = createHash("sha256")
    .update("Bearer " + env.CRON_SECRET)
    .digest();
  return timingSafeEqual(given, expected);
}
export async function POST(req: NextRequest) {
  if (!authorized(req)) return new Response(null, { status: 403 });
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
    for (const job of data) {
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
        if (!p) throw Error();
        const processed = p.processedJobs || [];
        const alreadyHandled =
          Boolean(job.external_id) && processed.includes(job.external_id);
        let changed = false;
        if (m.status) {
          const sent = p.messages.find((x) => x.external === m.id);
          if (!alreadyHandled && sent?.delivery !== m.status) {
            if (sent) sent.delivery = m.status;
            record(w, p, "WhatsApp delivery · " + m.status, false);
            changed = true;
          }
        } else if (
          !alreadyHandled &&
          !p.messages.some((x) => x.external === job.external_id)
        ) {
          let text = m.text?.body;
          if (m.audio && !env.LOCAL_TRANSCRIPTION_URL)
            throw Error("Transcription unavailable");
          if (m.audio && env.LOCAL_TRANSCRIPTION_URL) {
            const res = await fetch(env.LOCAL_TRANSCRIPTION_URL, {
              method: "POST",
              signal: AbortSignal.timeout(45000),
              body: await media(m.audio.id),
            });
            if (res.ok) text = (await res.json()).text;
            if (!text) throw Error("Transcription failed");
          }
          if (text) {
            if (text.length > 30000) throw Error("Too long");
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
            Object.assign(p.messages.at(-1)!, {
              sender: m.from,
              at: Number.isFinite(ts) && ts > 0 ? ts : Date.now(),
            });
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
        const { error } = await jobs()
          .update({ status: "done", payload: {}, last_error: null })
          .eq("id", job.id)
          .eq("status", "running")
          .eq("attempts", job.attempts + 1);
        if (error) throw error;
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
