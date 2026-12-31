import { NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { admin, env, fail, ok, load, save } from "@/services/store";
import { ingest, record } from "@/lib/engine";
import { analyse } from "@/services/ai";
import { routed } from "@/services/whatsapp";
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
    const { data: reminders, error: reminderError } =
      await admin().rpc("br_notify_due");
    if (reminderError) throw reminderError;
    const jobs = () => admin().from("processing_jobs");
    const reset = await jobs()
      .update({ status: "queued", last_error: "Lease expired" })
      .eq("status", "running")
      .lt("started_at", new Date(Date.now() - 300000).toISOString())
      .lt("attempts", 3);
    if (reset.error) throw reset.error;
    const failStale = await jobs()
      .update({ status: "failed", last_error: "Retry limit reached" })
      .eq("status", "running")
      .lt("started_at", new Date(Date.now() - 300000).toISOString())
      .gte("attempts", 3);

    if (failStale.error) throw failStale.error;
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
      const { data: claimed, error: claimError } = await jobs()
        .update({
          status: "running",
          started_at: new Date().toISOString(),
          attempts: job.attempts + 1,
        })
        .eq("id", job.id)
        .eq("status", "queued")
        .eq("attempts", job.attempts)
        .lte("available_at", new Date().toISOString())
        .select("id");
      if (claimError) throw claimError;
      if (!claimed?.length) continue;
      try {
        const w = await load(job.workspace_id),
          p = w.projects.find((x) => x.id === job.payload.pid),
          m = job.payload.message;
        if (!p) throw Error();
        const allowed = () =>
          routed(
            w,
            p,
            job.workspace_id,
            job.payload.phone,
            m.from || m.recipient_id,
          );
        if (!(await allowed())) {
          const cancelled = await jobs()
            .update({
              status: "cancelled",
              payload: {},
              last_error: "Route no longer authorised",
            })
            .eq("id", job.id)
            .eq("status", "running")
            .eq("attempts", job.attempts + 1);
          if (cancelled.error) throw cancelled.error;
          continue;
        }
        const processed = p.processedJobs || [];
        const alreadyHandled =
          Boolean(job.external_id) && processed.includes(job.external_id);
        let changed = false;
        if (m.status) {
          const sent = p.messages.find(
            (x) => x.out && x.channel === "WhatsApp" && x.external === m.id,
          );
          if (!sent) throw Error("Delivery awaiting reconciliation");
          const levels = ["sent", "failed", "delivered", "read"];
          if (
            !alreadyHandled &&
            levels.indexOf(m.status) > levels.indexOf(sent.delivery || "")
          ) {
            sent.delivery = m.status;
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
            const audio = await media(m.audio.id);
            if (!(await allowed())) throw Error("Route changed");
            const res = await fetch(env.LOCAL_TRANSCRIPTION_URL, {
              method: "POST",
              redirect: "error",
              signal: AbortSignal.timeout(45000),
              body: audio,
            });
            if (res.ok) text = (await res.json()).text;
            if (!text) throw Error("Transcription failed");
          }
          if (text) {
            if (
              typeof text !== "string" ||
              !text.trim() ||
              text.length > 30000 ||
              !(await allowed())
            )
              throw Error("Too long");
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
              invalidWindow:
                !Number.isSafeInteger(ts) || ts <= 0 || ts > Date.now(),
              at:
                Number.isSafeInteger(ts) && ts > 0 && ts <= Date.now()
                  ? ts
                  : Date.now(),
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
        if (changed) {
          if (!(await allowed())) throw Error();
          await save(job.workspace_id, w);
        }
        const { error } = await jobs()
          .update({ status: "done", payload: {}, last_error: null })
          .eq("id", job.id)
          .eq("status", "running")
          .eq("attempts", job.attempts + 1);
        if (error) throw error;
        completed++;
      } catch {
        const failed = await jobs()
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
        if (failed.error) throw failed.error;
      }
    }
    return ok({ completed, reminders });
  } catch (e) {
    return fail(e);
  }
}
