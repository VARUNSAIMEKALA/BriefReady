import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const e = process.env;
export const supabaseMissing = () =>
  (
    [
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
    ] as const
  ).filter((name) => !e[name]);
export const supabaseReady = () => supabaseMissing().length === 0;
export const local = () =>
  !e.VERCEL && !e.NEXT_PUBLIC_SUPABASE_URL && e.BR_LOCAL_AUTH === "true";
export async function sessionClient() {
  const jar = await cookies();
  return createServerClient(
    e.NEXT_PUBLIC_SUPABASE_URL!,
    e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (changes) => {
          for (const { name, value, options } of changes)
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: e.NEXT_PUBLIC_APP_URL?.startsWith("https:"),
            });
        },
      },
    },
  );
}
let db: DatabaseSync;
export function localDB() {
  if (!local()) throw Error("Local access disabled");
  if (!db) {
    const dir = e.BR_LOCAL_DIR || ".briefready/accounts";
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    db = new DatabaseSync(dir + "/accounts.sqlite");
    db.exec(`PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,digest BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid TEXT REFERENCES accounts ON DELETE CASCADE,expires INTEGER);
 CREATE TABLE IF NOT EXISTS workspace(id TEXT PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,rev INTEGER, data TEXT NOT NULL);`);
  }
  return db;
}
const random = () => randomBytes(32).toString("hex");
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export async function localLogin(
  email: string,
  password: string,
  signup: boolean,
) {
  const sql = localDB(),
    row = sql.prepare("SELECT * FROM accounts WHERE email=?").get(email);
  const salt = String(row?.salt || random());
  const derived = (await promisify(scrypt)(password, salt, 64)) as Buffer;
  if (
    (signup && row) ||
    (!signup && (!row || !timingSafeEqual(derived, row.digest as Uint8Array)))
  )
    return false;
  const id = String(row?.id || random());
  if (signup)
    sql
      .prepare("INSERT INTO accounts VALUES(?,?,?,?)")
      .run(id, email, salt, derived);
  const token = random();
  sql.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
  sql
    .prepare("INSERT INTO sessions VALUES(?,?,?)")
    .run(digest(token), id, Date.now() + 86400000);
  (await cookies()).set("br-session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 86400,
    secure: e.NEXT_PUBLIC_APP_URL?.startsWith("https:"),
  });
  return true;
}
export async function account() {
  if (local()) {
    const token = (await cookies()).get("br-session")?.value;
    if (!token) return;
    const row = localDB()
      .prepare(
        "SELECT accounts.id,email FROM sessions JOIN accounts ON uid=accounts.id WHERE token=? AND expires>?",
      )
      .get(digest(token), Date.now());
    if (row) return { id: String(row.id), email: String(row.email) };
  } else if (supabaseReady()) {
    const {
      data: { user },
    } = await (await sessionClient()).auth.getUser();
    if (user?.email_confirmed_at && user.email)
      return { id: user.id, email: user.email };
  }
}
export async function logout() {
  const jar = await cookies();
  if (local())
    localDB()
      .prepare("DELETE FROM sessions WHERE token=?")
      .run(digest(jar.get("br-session")?.value || ""));
  else if (supabaseReady()) {
    const { error } = await (
      await sessionClient()
    ).auth.signOut({ scope: "local" });
    if (error) throw error;
  }
  jar.delete("br-session");
  jar.delete("br-demo");
}
