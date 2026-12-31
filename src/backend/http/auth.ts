import { NextRequest } from "next/server";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { demoEnabled, supabaseConfigured } from "../config/env";
import { Failure } from "./response";

export const hash = (v: string) => createHash("sha256").update(v).digest("hex");
export const secret = () => randomBytes(32).toString("hex");

export function safeEqual(a: string, b: string) {
  const digestA = createHash("sha256").update(a).digest();
  const digestB = createHash("sha256").update(b).digest();
  return timingSafeEqual(digestA, digestB);
}

export async function identity(
  req: NextRequest,
  getUser: (jwt: string) => Promise<string | undefined>,
  start = false,
) {
  const jwt = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (jwt && !start) {
    if (!supabaseConfigured())
      throw new Failure("Supabase configuration required", 503);
    const uid = await getUser(jwt);
    if (!uid) throw new Failure("Session expired", 401);
    return { id: uid };
  }
  if (!demoEnabled()) throw new Failure("Demo disabled", 403);
  const existing = req.cookies.get("br-demo")?.value;
  if (!existing && !start)
    throw new Failure("Sign in or explore the demo", 401);
  const cookie = existing || secret();
  return { id: hash(cookie), cookie };
}
