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
    const { id } = await identity(req),
      w = await load(id);
    const token = (await req.json()).id;
    const asset = w.projects
      .flatMap((p) => p.links)
      .find((l) => l.token === token)?.asset;
    if (!asset || w.demo || !asset.startsWith(id + "/"))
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
