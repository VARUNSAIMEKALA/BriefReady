import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env, Failure, admin, load, save } from "./store";
import { ingest, record, Project } from "@/lib/engine";
import { analyse } from "./ai";
const key = () => {
  const bytes = Buffer.from(env.INTEGRATION_ENCRYPTION_KEY || "", "base64");
  if (bytes.length !== 32)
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
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}
export function open(text: string) {
  const bytes = Buffer.from(text, "base64url"),
    cipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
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
type Header = { name: string; value: string };
const header = (headers: Header[], key: string) =>
  headers
    .find((h) => h.name.toLowerCase() === key)
    ?.value.replace(/[\r\n]/g, " ") || "";
export async function grant(id: string, revoke = false) {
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
    await exchange({ grant_type: "refresh_token", refresh_token: refresh })
  ).access_token as string;
}
export async function conversations(id: string, email: string) {
  const token = await grant(id);
  const result = await call(
    gmail +
      "threads?maxResults=25&q=" +
      encodeURIComponent("from:" + email + " -in:spam -in:trash"),
    token,
  );
  return (result.threads || []).map((t: { id: string; snippet: string }) => ({
    id: t.id,
    title: t.snippet || "Open selected conversation",
  }));
}
type Mail = {
  id: string;
  labelIds?: string[];
  internalDate: string;
  snippet: string;
  payload: Part & { headers: Header[] };
};
function eligible(m: Mail, email: string) {
  if (m.labelIds?.some((l) => ["SENT", "DRAFT", "SPAM", "TRASH"].includes(l)))
    return false;
  const from = header(m.payload.headers, "from");
  return (
    (from.match(/<([^<>]+)>/)?.[1] || from).toLowerCase() ===
    email.toLowerCase()
  );
}
export async function choices(id: string, thread: string, email: string) {
  const { messages } = await call(
    gmail +
      "threads/" +
      encodeURIComponent(thread) +
      "?format=metadata&metadataHeaders=From&metadataHeaders=Subject",
    await grant(id),
  );
  return (messages as Mail[])
    .filter((m) => eligible(m, email))
    .map((m) => ({
      id: m.id,
      title:
        new Date(+m.internalDate).toISOString() +
        " · " +
        header(m.payload.headers, "subject"),
    }));
}
export async function sync(
  id: string,
  pid: string,
  thread: string,
  email: string,
  message: string,
) {
  const w = await load(id),
    p = w.projects.find((x) => x.id === pid);
  if (!p) throw new Failure("Unknown project", 404);
  const token = await grant(id);
  const result = await call(
    gmail + "threads/" + encodeURIComponent(thread) + "?format=full",
    token,
  );
  let count = 0;
  for (const m of result.messages) {
    const external = "gmail:" + thread + ":" + m.id;
    if (m.id !== message || !eligible(m, email)) continue;
    if (w.projects.some((x) => x.messages.some((y) => y.external === external)))
      throw new Failure("Message already imported", 409);
    const from = header(m.payload.headers, "from");
    const sender = from.match(/<([^<>]+)>/)?.[1] || from;
    if (sender.toLowerCase() !== email.toLowerCase()) continue;
    const text = plain(m.payload).trim();
    if (!text || isSensitiveEmail(text)) continue;
    if (text.length > 30000)
      throw new Failure(
        "Message too long. Import a reviewed excerpt manually.",
      );
    ingest(w, p, text, "Gmail", false, external, await analyse(w, p, text));
    Object.assign(p.messages.at(-1)!, {
      sender,
      thread,
      at: Number(m.internalDate),
      subject: header(m.payload.headers, "subject"),
      reference: header(m.payload.headers, "message-id"),
    });
    if (++count === 1) break;
  }
  if (!count)
    throw new Failure("Message unavailable, sensitive or without plain text");
  record(w, p, "Gmail sync · " + count + " imported", false);
  await save(id, w);
  return count;
}
export async function deliver(
  id: string,
  p: Project,
  channel: string,
  text: string,
) {
  const last = p.messages.findLast(
    (m) => m.channel === channel && !m.out && m.external,
  );
  if (!last?.sender)
    throw new Failure("Import a verified client message first");
  if (channel === "Gmail" && last.thread) {
    const cleanSender = last.sender.replace(/[\r\n]/g, " ");
    const cleanSubject = (last.subject || "").replace(/[\r\n]/g, " ").trim();
    const subject = cleanSubject
      ? /^re:/i.test(cleanSubject)
        ? cleanSubject
        : "Re: " + cleanSubject
      : "";
    const raw = [
      "To: " + cleanSender,
      ...(subject ? ["Subject: " + subject] : []),
      ...(last.reference
        ? ["In-Reply-To: " + last.reference, "References: " + last.reference]
        : []),
      "Content-Type: text/plain; charset=utf-8",
      "",
      text,
    ].join("\r\n");
    const mail = await gmailReply(await grant(id), last.thread, raw, false);
    return "gmail:" + last.thread + ":" + mail.id;
  }
  if (channel === "WhatsApp") {
    const { data } = await admin()
      .from("whatsapp_routes")
      .select("sender")
      .eq("workspace_id", id)
      .eq("project_id", p.id)
      .eq("sender", last.sender)
      .eq("phone_id", env.WHATSAPP_PHONE_NUMBER_ID)
      .maybeSingle();
    if (!data) throw new Failure("No authorised WhatsApp route");
    const sent = await whatsappReply(text, last.at, last.sender);
    return sent.messages[0].id;
  }
  throw new Failure("No verified reply destination");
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
const graph = () => "https://graph.facebook.com/" + env.META_GRAPH_VERSION + "/";
export async function whatsappStatus() {
  if (
    !env.WHATSAPP_ACCESS_TOKEN ||
    !env.META_GRAPH_VERSION ||
    !env.WHATSAPP_PHONE_NUMBER_ID
  )
    throw new Failure("Configure WhatsApp Business");
  return call(
    graph() + env.WHATSAPP_PHONE_NUMBER_ID + "?fields=id",
    env.WHATSAPP_ACCESS_TOKEN,
  );
}
export function whatsappReply(
  text: string,
  lastInbound: number,
  sender: string,
  template?: string,
) {
  if (!sender || !env.WHATSAPP_ACCESS_TOKEN)
    throw new Failure("Test number not configured");
  if (!template && Date.now() - lastInbound >= 86400000)
    throw new Failure("Approved template required");
  return call(
    graph() + env.WHATSAPP_PHONE_NUMBER_ID + "/messages",
    env.WHATSAPP_ACCESS_TOKEN,
    {
      messaging_product: "whatsapp",
      to: sender,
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
    meta.file_size > 8388608
  )
    throw new Failure("Unsupported media");
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    redirect: "error",
    headers: { Authorization: "Bearer " + token },
  });
  if (!res.ok) throw new Failure("Media unavailable");
  return res.arrayBuffer();
}
