import { NextRequest } from "next/server";
import { env, identity, fail, Failure } from "@/backend/services/store";

export async function POST(req: NextRequest) {
  try {
    const { id } = await identity(req);
    if (!env.LOCAL_TRANSCRIPTION_URL || id.length !== 36)
      throw new Failure("Sign in and configure transcription", 403);
    const contentLength = req.headers.get("content-length");
    if (
      !/^audio\/(ogg|mpeg|mp3|wav|x-wav|webm|mp4|x-m4a)/.test(
        req.headers.get("content-type") || "",
      ) ||
      (contentLength !== null && Number(contentLength) > 8388608)
    )
      throw new Failure("Invalid audio");
    const body = await req.arrayBuffer();
    if (!body.byteLength || body.byteLength > 8388608)
      throw new Failure("Invalid audio");
    const result = await fetch(env.LOCAL_TRANSCRIPTION_URL, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(60000),
    });
    if (!result.ok) throw new Failure("Transcription failed");
    return Response.json(await result.json());
  } catch (e) {
    return fail(e);
  }
}
