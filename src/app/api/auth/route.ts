import { jsonBody, rateKey } from "@/services/store";
import { NextRequest } from "next/server";
import { z } from "zod";
import {
  local,
  localLogin,
  supabaseReady,
  sessionClient,
  account,
} from "@/services/account";
import { check, ok, fail, Failure, env } from "@/services/store";
const attempts = new Map<string, number[]>();
export async function POST(req: NextRequest) {
  try {
    check(req);
    const { op, email, password } = z
      .object({
        op: z.enum([
          "login",
          "signup",
          "google",
          "resend",
          "forgot-password",
          "reset-password",
          "session",
        ]),
        email: z.string().trim().toLowerCase().pipe(z.email()).optional(),
        password: z.string().min(8).max(128).optional(),
      })
      .parse(await jsonBody(req));
    if (op === "session") return ok(Boolean(await account()));
    if (attempts.size > 10000)
      for (const [address, times] of attempts)
        if ((times.at(-1) || 0) < Date.now() - 60000) attempts.delete(address);
    const key = rateKey(req),
      recent = (attempts.get(key) || []).filter((t) => t > Date.now() - 60000);
    if (recent.length >= 15)
      throw new Failure("Please wait one minute and try again", 429);
    attempts.set(key, [...recent, Date.now()]);
    if (local() && email && password && ["login", "signup"].includes(op)) {
      if (!(await localLogin(email, password, op === "signup")))
        throw new Failure(
          "Check your credentials or sign in to your existing account.",
          401,
        );
      return ok({ next: "/dashboard" });
    }
    if (!supabaseReady())
      throw new Failure("Supabase configuration required", 503);
    const { auth } = await sessionClient();
    const callback = new URL(
      "/auth/callback",
      env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin,
    ).href;
    if (op === "google") {
      const { data, error } = await auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callback,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error || !data.url)
        throw new Failure("Enable Google sign-in in Supabase.");
      return ok({ next: data.url });
    }
    if (op === "reset-password" && password) {
      if (!(await auth.getUser()).data.user)
        throw new Failure("Open a fresh recovery link first.", 401);
      const { error } = await auth.updateUser({ password });
      if (error)
        throw new Failure(
          "Password update failed. Use a fresh link and a different password.",
        );
      return ok({ next: "/dashboard" });
    }
    if (!email) throw new Failure("Email required");
    if (op === "forgot-password" || op === "resend") {
      const { error } =
        op === "resend"
          ? await auth.resend({
              type: "signup",
              email,
              options: { emailRedirectTo: callback },
            })
          : await auth.resetPasswordForEmail(email, {
              redirectTo: callback + "?reset=1",
            });
      if (error)
        throw new Failure(
          "Email request failed. Check configuration or retry later.",
        );
      return ok({ message: "If eligible, check your email to continue." });
    }
    if (!password || !["signup", "login"].includes(op))
      throw new Failure("Password required");
    const { data, error } =
      op === "signup"
        ? await auth.signUp({
            email,
            password,
            options: { emailRedirectTo: callback },
          })
        : await auth.signInWithPassword({ email, password });
    if (error)
      throw new Failure(
        "Check your details and verify your email. Existing users can sign in or reset their password.",
        401,
      );
    return ok(
      data.session
        ? { next: "/dashboard" }
        : {
            message:
              "Check your email for verification. If already registered, sign in.",
          },
    );
  } catch (e) {
    return fail(e);
  }
}
