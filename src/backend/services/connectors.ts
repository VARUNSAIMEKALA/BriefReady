import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env, Failure, admin, load, save } from "./store";
import { encryptionKeyBytes } from "../config/env";
import { ingest } from "@/shared/engine";
import { analyse } from "./ai";

const key = () => {
  const bytes = encryptionKeyBytes();
  if (!bytes)
    throw new Failure(
      "Invalid INTEGRATION_ENCRYPTION_KEY (expected 32 base64 bytes)",
      500,
    );
  return bytes;
};

export function isSensitiveEmail(text: string) {
  return (
    /\b(?:otp|one[- ]time(?: pass)?code|verification code|security code)\b[^\n]{0,20}\b\d{4,8}\b/i.test(
      text,
    ) ||
    /\bpassword\s*(?::|=|\bis\b)\s*(?!(?:reset|change|recovery|policy|manager|hashing|hashed|encrypted|required|optional|stored|masked|strength|protection|minimum)\b)\S+/i.test(
      text,
    ) ||
    /\b(?:bank statement|cvv\s*(?::|=|\bis\b)\s*\d{3,4})\b/i.test(text)
  );
}

export function seal(text: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function open(text: string) {
  const bytes = Buffer.from(text, "base64url");
  const cipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([
    cipher.update(bytes.subarray(28)),
    cipher.final(),
  ]).toString();
}

async function call(url: string, token: string, body?: object) {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok)
    throw new Failure(
      res.status === 401
        ? "Expired connection. Reconnect."
        : "Provider rejected the request.",
      502,
    );
  return res.json();
}

export async function exchange(params: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      ...params,
    }),
  });
  if (!res.ok) throw new Failure("Google access expired. Reconnect.", 401);
  return res.json();
}

const gmail = "https://gmail.googleapis.com/gmail/v1/users/me/";
type Part = { mimeType: string; body: { data?: string }; parts?: Part[] };

function plain(part: Part): string {
  if (part.mimeType === "text/plain" && part.body.data)
    return Buffer.from(part.body.data, "base64url").toString();
  return part.parts?.map(plain).join("\n") || "";
}

export async function gmailGrant(id: string, revoke = false) {
  const { data } = await admin()
    .from("integrations")
    .select("secret")
    .eq("workspace_id", id)
    .eq("provider", "gmail")
    .maybeSingle();
  if (!data) throw new Failure("Disconnected · connect Gmail first");
  const refresh = open(data.secret);
  if (revoke) {
    const res = await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      body: new URLSearchParams({ token: refresh }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok && res.status !== 400)
      throw new Failure(
        "Revocation failed. Retry or revoke in Google settings.",
      );
    return "";
  }
  return (
    await exchange({
      grant_type: "refresh_token",
      refresh_token: refresh,
    })
  ).access_token as string;
}

export async function gmailThreads(id: string, email: string) {
  const token = await gmailGrant(id);
  const result = await call(
    gmail +
      "threads?maxResults=25&q=" +
      encodeURIComponent("from:" + email + " -in:spam -in:trash"),
    token,
  );
  return ((result.threads || []) as { id: string; snippet?: string }[]).map(
    (t) => ({
      id: t.id,
      title: t.snippet || "Open selected conversation",
    }),
  );
}

export async function sync(id: string, pid: string, thread: string) {
  const w = await load(id);
  const p = w.projects.find((x) => x.id === pid);
  if (!p) throw new Failure("Unknown project", 404);
  const token = await gmailGrant(id);
  const result = await call(
    gmail + "threads/" + encodeURIComponent(thread) + "?format=full",
    token,
  );
  let count = 0;
  for (const m of result.messages || []) {
    const external = "gmail:" + thread + ":" + m.id;
    if (
      m.labelIds?.some((l: string) =>
        ["SENT", "DRAFT", "SPAM", "TRASH"].includes(l),
      ) ||
      p.messages.some((x) => x.external === external)
    )
      continue;
    const text = plain(m.payload).trim().slice(0, 30000);
    if (!text || isSensitiveEmail(text)) continue;
    ingest(w, p, text, "Gmail", false, external, await analyse(w, p, text));
    count++;
  }
  if (count) await save(id, w);
  return count;
}

export const attachment = (token: string, mid: string, aid: string) =>
  call(
    gmail +
      "messages/" +
      encodeURIComponent(mid) +
      "/attachments/" +
      encodeURIComponent(aid),
    token,
  );

export function gmailReply(
  token: string,
  threadId: string,
  rawMime: string,
  draft = true,
) {
  const message = { threadId, raw: Buffer.from(rawMime).toString("base64url") };
  return call(
    gmail + (draft ? "drafts" : "messages/send"),
    token,
    draft ? { message } : message,
  );
}

const graph = () =>
  "https://graph.facebook.com/" + (env.META_GRAPH_VERSION || "") + "/";

export function whatsappReply(
  text: string,
  lastInbound: number,
  template?: string,
) {
  if (
    !env.WHATSAPP_TEST_SENDER ||
    !env.WHATSAPP_ACCESS_TOKEN ||
    !env.WHATSAPP_PHONE_NUMBER_ID ||
    !env.META_GRAPH_VERSION
  )
    throw new Failure("Test number not configured");
  if (!template && Date.now() - lastInbound >= 86400000)
    throw new Failure("Approved template required");
  return call(
    graph() + env.WHATSAPP_PHONE_NUMBER_ID + "/messages",
    env.WHATSAPP_ACCESS_TOKEN,
    {
      messaging_product: "whatsapp",
      to: env.WHATSAPP_TEST_SENDER,
      ...(template
        ? {
            type: "template",
            template: { name: template, language: { code: "en_US" } },
          }
        : { type: "text", text: { body: text } }),
    },
  );
}

export async function media(id: string) {
  const token = env.WHATSAPP_ACCESS_TOKEN!;
  const meta = await call(graph() + encodeURIComponent(id), token);
  const url = new URL(meta.url);
  if (
    url.protocol !== "https:" ||
    url.hostname !== "lookaside.fbsbx.com" ||
    !Number.isFinite(meta.file_size) ||
    meta.file_size <= 0 ||
    meta.file_size > 8388608
  )
    throw new Failure("Unsupported media");
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    headers: { Authorization: "Bearer " + token },
    redirect: "error",
  });
  if (!res.ok) throw new Failure("Media unavailable");
  return res.arrayBuffer();
}
