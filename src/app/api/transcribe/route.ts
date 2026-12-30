import { NextRequest } from "next/server";
import { env, identity, fail, Failure } from "@/services/store";
export async function POST(req: NextRequest) {
  try {
    await identity(req);
    if (!env.LOCAL_TRANSCRIPTION_URL)
      throw new Failure("Sign in and configure transcription", 403);
    if (
      !/^audio\/(ogg|mpeg|wav|x-wav|webm)/.test(
        req.headers.get("content-type") || "",
      ) ||
      Number(req.headers.get("content-length") || Infinity) > 8388608
    )
      throw new Failure("Invalid audio");
    const result = await fetch(env.LOCAL_TRANSCRIPTION_URL, {
      method: "POST",
      body: await req.arrayBuffer(),
      signal: AbortSignal.timeout(60000),
    });
    if (!result.ok) throw new Failure("Transcription failed");
    return Response.json(await result.json());
  } catch (e) {
    return fail(e);
  }
}
