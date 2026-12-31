import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import { init, Workspace } from "@/lib/engine";
import { z } from "zod";
export const env = process.env;
export const admin = () =>
  createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
export const hash = (v: string) => createHash("sha256").update(v).digest("hex");
export const secret = () => randomBytes(32).toString("hex");
const dir = process.cwd() + "/.briefready/";
export class Failure extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
const limits = new Map<string, number>();
export function check(req: NextRequest) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    throw new Failure("Forbidden", 403);
  if (Number(req.headers.get("content-length")) > 500000)
    throw new Failure("Input too large", 413);
  const key = req.headers.get("x-forwarded-for") || "local";
  const now = Date.now(),
    next = Math.max(limits.get(key) || 0, now) + 150;
  if (next > now + 30000) throw new Failure("Slow down and retry", 429);
  limits.set(key, next);
}
export async function identity(req: NextRequest, start = false) {
  const jwt = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (jwt && !start) {
    const { data } = await admin().auth.getUser(jwt);
    if (!data.user) throw new Failure("Session expired", 401);
    return { id: data.user.id };
  }
  if (env.DEMO_MODE_ENABLED === "false")
    throw new Failure("Demo disabled", 403);
  const existing = req.cookies.get("br-demo")?.value;
  if (!existing && !start)
    throw new Failure("Sign in or explore the demo", 401);
  const cookie = existing || secret();
  return { id: hash(cookie), cookie };
}
export async function load(id: string, create = false): Promise<Workspace> {
  if (/^[a-f0-9]{64}$/.test(id)) {
    try {
      return JSON.parse(await readFile(dir + id, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
  } else {
    z.uuid().parse(id);
    const { data, error } = await admin()
      .from("workspaces")
      .select("data")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (data) return data.data;
  }
  if (!create) throw new Failure("Not found", 404);
  const w = init(id.length === 64);
  await save(id, w);
  return w;
}
const busy = new Set<string>();
export async function save(id: string, w: Workspace) {
  const rev = w.rev++;
  const conflict = new Failure(
    "Workspace changed. Refresh before retrying.",
    409,
  );
  if (w.demo) {
    if (busy.has(id)) throw conflict;
    busy.add(id);
    try {
      await mkdir(dir, { recursive: true });
      if (rev && (await load(id)).rev !== rev) throw conflict;
      const tmp = dir + id + ".tmp";
      await writeFile(tmp, JSON.stringify(w), { mode: 0o600 });
      await rename(tmp, dir + id);
    } finally {
      busy.delete(id);
    }
  } else {
    const table = admin().from("workspaces");
    const row = {
      id,
      rev: w.rev,
      data: w,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await (
      rev ? table.update(row).eq("id", id).eq("rev", rev) : table.insert(row)
    ).select("rev");
    if (error) throw error;
    if (!data?.length) throw conflict;
  }
}
export async function remove(id: string, w: Workspace) {
  if (w.demo) await unlink(dir + id);
  else {
    const files = w.projects.flatMap((p) =>
      p.links.flatMap((l) => (l.asset ? [l.asset] : [])),
    );
    if (
      files.length &&
      (await admin().storage.from("briefready").remove(files)).error
    )
      throw new Failure("Asset deletion failed");
    if ((await admin().auth.admin.deleteUser(id)).error)
      throw new Failure("Deletion failed");
  }
}
export function ok(data: unknown) {
  return NextResponse.json(
    { success: true, data, requestId: crypto.randomUUID() },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export function fail(e: unknown) {
  const status =
    e instanceof Failure
      ? e.status
      : e instanceof z.ZodError || e instanceof SyntaxError
        ? 400
        : 500;
  return NextResponse.json(
    {
      success: false,
      error: {
        code: status,
        message:
          e instanceof Failure
            ? e.message
            : status === 400
              ? "Check your input and try again"
              : "Operation failed. Check configuration and retry.",
      },
      requestId: crypto.randomUUID(),
    },
    { status },
  );
}
