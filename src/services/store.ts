import { workspacePatch } from "@/lib/patch";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { account, localDB, local } from "./account";
import { init, Workspace, defaults, uid } from "@/lib/engine";
import { z } from "zod";
export const env = process.env;
export const admin = () =>
  createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
export const hash = (v: string) => createHash("sha256").update(v).digest("hex");
export const secret = () => randomBytes(32).toString("hex");
export class Failure extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
const limits = new Map<string, number>();
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (req.headers.get("sec-fetch-site") === "cross-site") return false;
  if (!origin) return true;
  // NextURL normalizes loopback names. Compare the original HTTP authority.
  const expected = env.NEXT_PUBLIC_APP_URL
    ? new URL(env.NEXT_PUBLIC_APP_URL).origin
    : req.nextUrl.protocol +
      "//" +
      (req.headers.get("host") || req.nextUrl.host);
  return origin === expected;
}
// Trust forwarded addresses only behind a proxy that replaces the header.
export function rateKey(req: NextRequest) {
  const source = env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for")
    : env.BR_TRUST_PROXY === "true"
      ? req.headers.get("x-forwarded-for")
      : null;
  return source?.split(",")[0].trim().slice(0, 64) || "local";
}
export function check(req: NextRequest) {
  if (
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json" ||
    !sameOrigin(req)
  )
    throw new Failure("Forbidden", 403);
  if (Number(req.headers.get("content-length")) > 500000)
    throw new Failure("Input too large", 413);
  if (limits.size > 10000)
    for (const [ip, until] of limits) if (until < Date.now()) limits.delete(ip);
  const key = rateKey(req);
  const now = Date.now(),
    next = Math.max(limits.get(key) || 0, now) + 150;
  if (next > now + 30000) throw new Failure("Slow down and retry", 429);
  limits.set(key, next);
}
export async function identity(req: NextRequest) {
  const user = await account();
  if (!user) throw new Failure("Sign in required", 401);
  const id = req.headers.get("x-workspace") || user.id;
  if (id === user.id) return { ...user, role: "owner", actor: user.id };
  if (local() || !z.uuid().safeParse(id).success)
    throw new Failure("Forbidden", 403);
  const { data, error } = await admin()
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data || !["viewer", "member", "admin"].includes(data.role))
    throw new Failure("Forbidden", 403);
  return { ...user, id, role: data.role as string, actor: user.id };
}
export function normalize(w: Workspace) {
  w.clients ??= [];
  for (const p of w.projects) {
    p.currency ??= w.profile.currency || "INR";
    p.pricing = { ...defaults, ...p.pricing };
    for (const d of [...p.history, ...p.links, ...p.scenarios])
      d.pricing = { ...defaults, ...d.pricing };

    p.documents ??= [];
    if (!p.clientId) {
      let c = w.clients.find((c) => c.name === p.client);
      if (!c) {
        c = {
          id: uid(),
          name: p.client,
          archived: false,
          email: "",
          phone: "",
        };
        w.clients.push(c);
      }
      p.clientId = c.id;
    }
  }
  return w;
}
const previous = new WeakMap<Workspace, Workspace>();
export async function unchanged(id: string, rev: number) {
  if (local())
    return (
      localDB().prepare("select rev from workspace where id=?").get(id)?.rev ===
      rev
    );
  const { data, error } = await admin()
    .from("workspaces")
    .select("rev")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data?.rev === rev;
}
export async function load(
  id: string,
  create = false,
  email = "",
  forWrite = true,
): Promise<Workspace> {
  if (local()) {
    if (!/^[a-f0-9]{64}$/.test(id)) throw new Failure("Not found", 404);
    const row = localDB()
      .prepare("SELECT data FROM workspace WHERE id=?")
      .get(id);
    if (row) return normalize(JSON.parse(String(row.data)));
  } else {
    if (!z.uuid().safeParse(id).success) throw new Failure("Not found", 404);
    const { data, error } = await admin().rpc("br_read", { owner_id: id });
    if (error) throw error;
    if (data) {
      const stored = data._stored;
      delete data._stored;
      const w = normalize(data);
      if (stored && forWrite) previous.set(w, structuredClone(w));
      return w;
    }
  }
  if (!create) throw new Failure("Not found", 404);
  const w = init();
  w.profile = {
    name: email.split("@")[0],
    timezone: "Asia/Kolkata",
    currency: "INR",
  };
  try {
    await save(id, w);
  } catch (e) {
    if (e instanceof Failure && e.status === 409)
      return load(id, false, email, forWrite);
    throw e;
  }
  return w;
}
export async function save(id: string, w: Workspace) {
  const rev = w.rev;
  const nextRev = rev + 1;
  const next: Workspace = { ...w, rev: nextRev };
  const conflict = new Failure("Workspace changed. Refresh and retry.", 409);
  if (local()) {
    const db = localDB();
    const result = rev
      ? db
          .prepare("UPDATE workspace SET rev=?,data=? WHERE id=? AND rev=?")
          .run(nextRev, JSON.stringify(next), id, rev)
      : db
          .prepare("INSERT OR IGNORE INTO workspace VALUES(?,?,?)")
          .run(id, nextRev, JSON.stringify(next));
    if (!result.changes) throw conflict;
  } else {
    const { data, error } = await admin().rpc("br_save", {
      owner_id: id,
      expected: rev,
      payload: workspacePatch(next, previous.get(w)),
    });
    if (error) throw error;
    if (!data) throw conflict;
    previous.set(w, structuredClone(next));
  }
  w.rev = nextRev;
}
export async function remove(id: string, w: Workspace) {
  if (local()) {
    localDB().prepare("DELETE FROM accounts WHERE id=?").run(id);
    return;
  }
  const files = w.projects.flatMap((p) =>
    p.links.flatMap((l) => (l.asset ? [l.asset] : [])),
  );
  if (
    files.length &&
    (await admin().storage.from("briefready").remove(files)).error
  )
    throw new Failure("Asset removal failed");
  if ((await admin().auth.admin.deleteUser(id)).error)
    throw new Failure("Deletion failed");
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
export async function jsonBody(req: NextRequest) {
  const reader = req.body?.getReader();
  if (!reader) throw new Failure("Missing input");
  const decoder = new TextDecoder();
  let bytes = 0,
    body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 500000) {
      await reader.cancel();
      throw new Failure("Input too large", 413);
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
}
