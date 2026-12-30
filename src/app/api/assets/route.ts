import { jsonBody } from "@/services/store";
import { NextRequest } from "next/server";
import {
  admin,
  identity,
  load,
  check,
  ok,
  fail,
  Failure,
} from "@/services/store";
export async function POST(req: NextRequest) {
  try {
    check(req);
    const { id, role } = await identity(req),
      w = await load(id, false, "", false);
    if (!["owner", "admin"].includes(role))
      throw new Failure("Insufficient permissions", 403);
    const token = (await jsonBody(req)).id;
    const asset = w.projects
      .flatMap((p) => p.links)
      .find((l) => l.token === token)?.asset;
    if (!asset || id.length !== 36 || !asset.startsWith(id + "/"))
      throw new Failure("No asset", 404);
    const { data, error } = await admin()
      .storage.from("briefready")
      .createSignedUrl(asset, 60, { download: true });
    if (error) throw error;
    return ok(data.signedUrl);
  } catch (e) {
    return fail(e);
  }
}
