import { bounded, audioFormat } from "@/lib/bytes";
import { NextRequest } from "next/server";
import { env, sameOrigin, identity, fail, Failure } from "@/services/store";
export async function POST(req: NextRequest) {
  try {
    const { role } = await identity(req);
    if (role === "viewer" || !sameOrigin(req))
      throw new Failure("Forbidden", 403);
    if (!env.LOCAL_TRANSCRIPTION_URL)
      throw new Failure("Sign in and configure transcription", 403);
    const mime = req.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase()
      .replace("x-wav", "wav")
      .replace("x-m4a", "mp4")
      .replace("mp3", "mpeg");
    if (Number(req.headers.get("content-length")) > 8388608)
      throw new Failure("Invalid audio", 413);
    const bytes = await bounded(req.body, 8388608).catch(() => {
      throw new Failure("Invalid audio", 413);
    });
    if (!audioFormat(bytes) || mime !== "audio/" + audioFormat(bytes))
      throw new Failure("Invalid audio");
    const body = bytes.buffer;
    const result = await fetch(env.LOCAL_TRANSCRIPTION_URL, {
      method: "POST",
      redirect: "error",
      body,
      signal: AbortSignal.timeout(60000),
    });
    if (!result.ok) throw new Failure("Transcription failed");
    const { text } = await result.json();
    if (typeof text !== "string" || !text.trim() || text.length > 30000)
      throw new Failure("Invalid transcript");
    return Response.json(
      { text },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return fail(e);
  }
}
