import { NextRequest } from "next/server";
import { z } from "zod";
import {
  admin,
  load,
  save,
  check,
  ok,
  fail,
  Failure,
  jsonBody,
} from "@/backend/services/store";
import { record, included, current, cost, questions } from "@/shared/engine";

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
      w = await load(id);
    const p = w.projects.find((p) => p.links.some((l) => l.token === token)),
      a = p?.links.find((l) => l.token === token);
    if (!a || !p || Date.now() > a.expires)
      throw new Failure("Expired or revoked link", 410);
    if (a.state === "Pending" && p.version !== a.version)
      throw new Failure("Outdated proposal. Request a new link.", 409);
    if (state) {
      if (a.state !== "Pending")
        throw new Failure("Decision already recorded", 409);
      if (state === "Changes requested" && !comment)
        throw new Failure("Please describe the change");
      if (asset) {
        if (w.demo) throw new Failure("Assets require Supabase Storage");
        const data = Buffer.from(asset, "base64");
        const ext =
          data.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
            ? "png"
            : data.subarray(0, 3).toString("hex") === "ffd8ff"
              ? "jpg"
              : "";
        if (!ext) throw new Failure("Use a PNG or JPEG image");
        const path = id + "/" + p.id + "/" + crypto.randomUUID() + "." + ext;
        const { error } = await admin()
          .storage.from("briefready")
          .upload(path, data, {
            contentType: ext === "png" ? "image/png" : "image/jpeg",
          });
        if (error) throw new Failure("Upload failed");
        uploadedPath = path;
        a.asset = path;
      }
      Object.assign(a, { state, comment, time: Date.now() });
      record(w, p, "Client · " + state, false);
      await save(id, w);
      uploadedPath = "";
    }
    return ok({
      assets: !w.demo,
      name: p.name,
      client: p.client,
      doc: a.doc,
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
