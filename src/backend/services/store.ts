import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { NextRequest } from "next/server";
import {
  mkdir,
  readFile,
  writeFile,
  rename,
  unlink,
  stat,
} from "node:fs/promises";
import { z } from "zod";
import { init, safeHttpsUrl, Workspace } from "@/shared/engine";
import { env } from "../config/env";
import { Failure, check, fail, jsonBody, ok } from "../http/response";
import { hash, identity as resolveIdentity, safeEqual, secret, type AuthUser } from "../http/auth";

export { env, hash, secret, safeEqual, Failure, check, ok, fail, jsonBody };

let cachedAdmin: SupabaseClient<Database> | undefined;
let cachedAdminKey = "";

export const admin = () => {
  const url = env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = env.SUPABASE_SERVICE_ROLE_KEY || "";
  const sig = url + "\0" + key;
  if (!cachedAdmin || cachedAdminKey !== sig) {
    cachedAdmin = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedAdminKey = sig;
  }
  return cachedAdmin;
};

const dir = process.cwd() + "/.briefready/";
let dirReady = false;
const demoCache = new Map<
  string,
  { mtimeMs: number; size: number; rev: number; raw: string }
>();
const authCache = new Map<string, { user: AuthUser; expMs: number }>();
const supabaseCache = new Map<string, { rev: number; checkedAt: number }>();

function jwtExpiryMs(jwt: string) {
  try {
    const part = jwt.split(".")[1];
    if (!part) return 0;
    const payload = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export async function identity(req: NextRequest, start = false) {
  return resolveIdentity(
    req,
    async (jwt) => {
      const cacheKey = hash(jwt);
      const now = Date.now();
      const cached = authCache.get(cacheKey);
      if (cached && cached.expMs > now) return cached.user;
      if (cached) authCache.delete(cacheKey);
      const { data } = await admin().auth.getUser(jwt);
      const user = data.user;
      if (!user) return undefined;
      const meta = (user.user_metadata || {}) as Record<string, unknown>;
      const appMeta = (user.app_metadata || {}) as Record<string, unknown>;
      const name =
        typeof meta.full_name === "string"
          ? meta.full_name.trim().slice(0, 120)
          : typeof meta.name === "string"
            ? meta.name.trim().slice(0, 120)
            : "";
      const avatar = safeHttpsUrl(meta.avatar_url || meta.picture);
      const provider =
        typeof appMeta.provider === "string" ? appMeta.provider : "email";
      const resolved: AuthUser = {
        id: user.id,
        email: user.email || "",
        name,
        avatar,
        provider,
      };
      const jwtExp = jwtExpiryMs(jwt);
      const ttl = jwtExp > now ? Math.min(jwtExp, now + 60000) : now + 30000;
      if (authCache.size > 500) {
        const firstKey = authCache.keys().next().value;
        if (firstKey) authCache.delete(firstKey);
      }
      authCache.set(cacheKey, { user: resolved, expMs: ttl });
      return resolved;
    },
    start,
  );
}

export async function unchanged(id: string, rev: number) {
  if (/^[a-f0-9]{64}$/.test(id)) {
    const cached = demoCache.get(id);
    if (cached) {
      try {
        const info = await stat(dir + id);
        if (info.mtimeMs === cached.mtimeMs && info.size === cached.size)
          return cached.rev === rev;
      } catch {
        demoCache.delete(id);
      }
    }
    try {
      const raw = await readFile(dir + id, "utf8");
      const info = await stat(dir + id);
      const parsed = JSON.parse(raw) as Workspace;
      demoCache.set(id, {
        mtimeMs: info.mtimeMs,
        size: info.size,
        rev: parsed.rev,
        raw,
      });
      return parsed.rev === rev;
    } catch {
      return false;
    }
  }
  if (!z.uuid().safeParse(id).success) return false;
  const cached = supabaseCache.get(id);
  const now = Date.now();
  if (cached && cached.rev === rev && now - cached.checkedAt < 5000) return true;
  const { data, error } = await admin()
    .from("workspaces")
    .select("rev")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (data && cached && cached.rev === data.rev) cached.checkedAt = now;
  return data?.rev === rev;
}

export async function load(
  id: string,
  create = false,
  profileSeed?: { name?: string; email?: string; avatar?: string },
): Promise<Workspace> {
  if (/^[a-f0-9]{64}$/.test(id)) {
    const file = dir + id;
    const cached = demoCache.get(id);
    if (cached) {
      try {
        const info = await stat(file);
        if (info.mtimeMs === cached.mtimeMs && info.size === cached.size)
          return JSON.parse(cached.raw);
      } catch (e) {
        demoCache.delete(id);
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      }
    }
    try {
      const raw = await readFile(file, "utf8");
      const info = await stat(file);
      const parsed = JSON.parse(raw) as Workspace;
      demoCache.set(id, {
        mtimeMs: info.mtimeMs,
        size: info.size,
        rev: parsed.rev,
        raw,
      });
      return parsed;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
  } else {
    if (!z.uuid().safeParse(id).success) throw new Failure("Not found", 404);
    const { data, error } = await admin()
      .from("workspaces")
      .select("data")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (data) {
      supabaseCache.set(id, { rev: data.data.rev, checkedAt: Date.now() });
      return data.data;
    }
  }
  if (!create) throw new Failure("Not found", 404);
  const w = init(id.length === 64);
  if (!w.demo && profileSeed) {
    w.profile = {
      ...w.profile,
      name: profileSeed.name || profileSeed.email?.split("@")[0] || "",
      ...(profileSeed.avatar ? { photo: profileSeed.avatar } : {}),
      currency: "INR",
      timezone: "Asia/Kolkata",
    };
  }
  try {
    await save(id, w);
  } catch (e) {
    if (e instanceof Failure && e.status === 409) return load(id, false);
    throw e;
  }
  return w;
}

const busy = new Set<string>();

export async function save(id: string, w: Workspace) {
  const rev = w.rev;
  const nextRev = rev + 1;
  const next: Workspace = { ...w, rev: nextRev };
  const conflict = new Failure(
    "Workspace changed. Refresh before retrying.",
    409,
  );
  if (w.demo) {
    if (busy.has(id)) throw conflict;
    busy.add(id);
    try {
      const file = dir + id;
      if (rev) {
        let currentRev: number | undefined;
        const cached = demoCache.get(id);
        if (cached) {
          try {
            const info = await stat(file);
            if (info.mtimeMs === cached.mtimeMs && info.size === cached.size)
              currentRev = cached.rev;
          } catch {
            demoCache.delete(id);
          }
        }
        if (currentRev === undefined) currentRev = (await load(id)).rev;
        if (currentRev !== rev) throw conflict;
      }
      if (!dirReady) {
        await mkdir(dir, { recursive: true });
        dirReady = true;
      }
      const serialized = JSON.stringify(next);
      const tmp = file + ".tmp";
      await writeFile(tmp, serialized, { mode: 0o600 });
      await rename(tmp, file);
      const info = await stat(file);
      demoCache.set(id, {
        mtimeMs: info.mtimeMs,
        size: info.size,
        rev: nextRev,
        raw: serialized,
      });
    } finally {
      busy.delete(id);
    }
  } else {
    const table = admin().from("workspaces");
    const row = {
      id,
      rev: nextRev,
      data: next,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await (
      rev ? table.update(row).eq("id", id).eq("rev", rev) : table.insert(row)
    ).select("rev");
    if (error) throw error;
    if (!data?.length) throw conflict;
    supabaseCache.set(id, {
      rev: nextRev,
      checkedAt: Date.now(),
    });
  }
  w.rev = nextRev;
}

export async function remove(id: string, w: Workspace) {
  if (w.demo) {
    demoCache.delete(id);
    await unlink(dir + id);
  } else {
    supabaseCache.delete(id);
    for (const [k, v] of authCache) {
      if (v.user.id === id) authCache.delete(k);
    }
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
