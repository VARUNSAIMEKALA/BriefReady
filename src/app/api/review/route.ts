import sharp from "sharp";
import { jsonBody } from "@/services/store";
import { NextRequest } from "next/server";
import { z } from "zod";
import { local } from "@/services/account";
import { admin, load, save, check, ok, fail, Failure } from "@/services/store";
import { analyse } from "@/services/ai";
import {
  ingest,
  blockers,
  record,
  included,
  current,
  cost,
  questions,
} from "@/lib/engine";
export async function POST(req: NextRequest) {
  let uploadedPath = "";
  try {
    check(req);
    const { token, state, comment, asset } = z
      .object({
        asset: z.string().max(400000).optional(),
        token: z
          .string()
          .regex(/^(?:[a-f0-9]{64}|[a-f0-9-]{36})\.[a-f0-9]{64}$/),
        state: z.enum(["Approved", "Changes requested"]).optional(),
        comment: z.string().trim().max(3000).default(""),
      })
      .parse(await jsonBody(req));
    const id = token.split(".")[0],
      w = await load(id, false, "", Boolean(state));
    const p = w.projects.find((p) => p.links.some((l) => l.token === token)),
      a = p?.links.find((l) => l.token === token);
    if (!a || !p || !(a.expires > Date.now()))
      throw new Failure("Expired or revoked link", 410);
    if (a.state === "Pending" && p.version !== a.version)
      throw new Failure("Outdated proposal. Request a new link.", 409);
    if (state) {
      if (state === "Approved" && (a.draftOnly || blockers(a).length))
        throw new Failure("Incomplete scope can only receive feedback", 409);
      if (a.state !== "Pending")
        throw new Failure("Decision already recorded", 409);
      if (state === "Changes requested" && !comment)
        throw new Failure("Please describe the change");
      if (asset) {
        if (local()) throw new Failure("Assets require Supabase Storage");
        const data = Buffer.from(asset, "base64");
        const ext =
          data.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
            ? "png"
            : data.subarray(0, 3).toString("hex") === "ffd8ff"
              ? "jpg"
              : "";
        if (!ext) throw new Failure("Use a PNG or JPEG image");
        const cleaned = await sharp(data, {
          limitInputPixels: 12000000,
          failOn: "warning",
        })
          .rotate()
          .toFormat(ext === "png" ? "png" : "jpeg")
          .toBuffer()
          .catch(() => {
            throw new Failure("Invalid or oversized image");
          });
        if (cleaned.length > 500000)
          throw new Failure("Please resize the image");
        const path = id + "/" + p.id + "/" + crypto.randomUUID() + "." + ext;
        const { error } = await admin()
          .storage.from("briefready")
          .upload(path, cleaned, {
            contentType: ext === "png" ? "image/png" : "image/jpeg",
          });
        if (error) throw new Failure("Upload failed");
        uploadedPath = path;
        a.asset = path;
      }
      Object.assign(a, { state, comment, time: Date.now() });
      if (comment)
        ingest(
          w,
          p,
          comment,
          "Client review",
          false,
          "review:" + a.version + ":" + a.time,
          await analyse(w, p, comment),
        );
      record(w, p, "Client · " + state, false);
      await save(id, w);
      uploadedPath = "";
    }
    return ok({
      draftOnly: a.draftOnly || blockers(a).length > 0,
      assets: !local(),
      name: a.projectName ?? p.name,
      client: a.clientName ?? p.client,
      doc: a.doc,
      rich: a.rich,
      kind: a.kind,
      version: a.version,
      state: a.state,
      comment: a.comment,
      estimate: cost(a),
      currency: a.currency,
      features: included(a).map((r) => r.title),
      excluded: current(a)
        .filter((r) => r.status === "Excluded" && r.review === "Accepted")
        .map((r) => r.title),
      questions: questions(a),
    });
  } catch (e) {
    if (uploadedPath)
      await admin()
        .storage.from("briefready")
        .remove([uploadedPath])
        .catch(() => {});
    return fail(e);
  }
}
