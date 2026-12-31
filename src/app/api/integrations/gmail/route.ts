import { jsonBody, load, save } from "@/services/store";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  env,
  admin,
  identity,
  check,
  ok,
  fail,
  Failure,
  secret,
} from "@/services/store";
import {
  seal,
  open,
  exchange,
  sync,
  grant,
  conversations,
  choices,
  associate,
} from "@/services/connectors";
export async function POST(req: NextRequest) {
  try {
    check(req);
    const { id, role, actor } = await identity(req);
    if (role !== "owner" || id !== actor)
      throw new Failure("Owner access required", 403);
    if (id.length !== 36) throw new Failure("Sign in to connect Gmail", 403);
    const { op, pid, thread, confirmed, message } = z
      .strictObject({
        op: z.enum([
          "connect",
          "disconnect",
          "sync",
          "status",
          "messages",
          "threads",
          "link",
          "unlink",
        ]),
        message: z
          .string()
          .regex(/^[a-f0-9]{6,40}$/i)
          .optional(),
        confirmed: z.boolean().optional(),
        pid: z.uuid().optional(),
        thread: z
          .string()
          .regex(/^[a-f0-9]{6,40}$/i)
          .optional(),
      })
      .parse(await jsonBody(req));
    if (op === "status") {
      await grant(id);
      return ok("Connected");
    }
    if (op === "threads" && pid) return ok(await conversations(id, pid));
    if (pid && thread) {
      if (op === "messages") return ok(await choices(id, pid, thread));
      if (op === "unlink" || (op === "link" && confirmed))
        return ok(await associate(id, pid, thread, op === "link"));
      if (op === "sync" && confirmed && message)
        return ok(await sync(id, pid, thread, message));
    }
    if (op !== "connect" && op !== "disconnect")
      throw new Failure("Missing selection");
    if (op === "disconnect") {
      await grant(id, true);
      const { error } = await admin()
        .from("integrations")
        .delete()
        .eq("workspace_id", id)
        .eq("provider", "gmail");
      if (error) throw error;
      const w = await load(id);
      for (const p of w.projects) delete p.gmail;
      await save(id, w);
      return ok(true);
    }
    if (
      !env.GOOGLE_CLIENT_ID ||
      !env.GOOGLE_REDIRECT_URI ||
      !env.GOOGLE_CLIENT_SECRET ||
      !env.INTEGRATION_ENCRYPTION_KEY
    )
      throw new Failure("Gmail setup required");
    const state = secret();
    const res = ok(
      "https://accounts.google.com/o/oauth2/v2/auth?" +
        new URLSearchParams({
          state,
          client_id: env.GOOGLE_CLIENT_ID,
          redirect_uri: env.GOOGLE_REDIRECT_URI,
          response_type: "code",
          scope:
            "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send",
          prompt: "select_account consent",
          access_type: "offline",
        }),
    );
    res.cookies.set(
      "br-oauth",
      seal(id + ":" + state + ":" + (Date.now() + 600000)),
      {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 600,
        secure: env.NEXT_PUBLIC_APP_URL
          ? env.NEXT_PUBLIC_APP_URL.startsWith("https:")
          : req.nextUrl.protocol === "https:",
      },
    );
    return res;
  } catch (e) {
    return fail(e);
  }
}
export async function GET(req: NextRequest) {
  const base = env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
  try {
    if (req.nextUrl.searchParams.get("error")) {
      const denied = NextResponse.redirect(
        new URL("/integrations?gmail=denied", base),
      );
      denied.cookies.delete("br-oauth");
      return denied;
    }
    const rawCookie = req.cookies.get("br-oauth")?.value || "";
    if (!rawCookie)
      throw new Failure(
        "Invalid or expired OAuth state. Reconnect Gmail.",
        403,
      );
    let opened = "";
    try {
      opened = open(rawCookie);
    } catch {
      throw new Failure(
        "Invalid or expired OAuth state. Reconnect Gmail.",
        403,
      );
    }
    const [id, state, expires] = opened.split(":");
    const user = await identity(req);
    if (
      user.id !== id ||
      user.actor !== id ||
      user.role !== "owner" ||
      !(+expires > Date.now())
    )
      throw new Failure("Account changed", 403);
    const code = req.nextUrl.searchParams.get("code");
    if (!state || state !== req.nextUrl.searchParams.get("state") || !code)
      throw new Failure("Invalid OAuth callback", 403);
    if (!env.GOOGLE_REDIRECT_URI)
      throw new Failure("Gmail setup required", 500);
    const tokens = await exchange({
      grant_type: "authorization_code",
      code,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
    });
    if (!tokens.refresh_token)
      throw new Failure("Reconnect and grant offline access");
    const { error } = await admin()
      .from("integrations")
      .upsert({
        workspace_id: id,
        provider: "gmail",
        secret: seal(tokens.refresh_token),
      });
    if (error) throw error;
    const w = await load(id);
    if (w.projects.some((p) => p.gmail)) {
      for (const p of w.projects) delete p.gmail;
      await save(id, w);
    }
    const res = NextResponse.redirect(
      new URL("/integrations?gmail=connected", base),
    );
    res.cookies.delete("br-oauth");
    return res;
  } catch (e) {
    return fail(e);
  }
}
