import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { bounded, audioFormat } from "@/lib/bytes";
import { z } from "zod";
import { isSensitiveEmail, unsafeInstruction } from "@/lib/privacy";
export { isSensitiveEmail };
import { env, hash, Failure, admin, load, save } from "./store";
import { ingest, record, Project, Workspace } from "@/lib/engine";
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
    redirect: "error",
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
    redirect: "error",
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
type Part = {
  mimeType: string;
  filename?: string;
  body?: { data?: string };
  parts?: Part[];
};
function plain(part: Part): string {
  if (part.filename || part.mimeType === "message/rfc822") return "";
  if (part.mimeType === "text/plain" && part.body?.data)
    return Buffer.from(part.body.data, "base64url").toString();
  return part.parts?.map(plain).join("\n") || "";
}
type Header = { name: string; value: string };
const header = (headers: Header[], key: string) =>
  headers
    .find((h) => h.name.toLowerCase() === key)
    ?.value.replace(/[\r\n]/g, " ")
    .trim() || "";
async function connection(id: string) {
  const { data, error } = await admin()
    .from("integrations")
    .select("secret")
    .eq("workspace_id", id)
    .eq("provider", "gmail")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Failure("Disconnected · connect Gmail first");
  return { key: hash(data.secret), secret: data.secret as string };
}
export async function grant(id: string, revoke = false, expected?: string) {
  const data = await connection(id);
  if (expected && expected !== data.key)
    throw new Failure("Gmail connection changed. Link the thread again.", 403);
  const refresh = open(data.secret);
  if (revoke) {
    const res = await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      redirect: "error",
      body: new URLSearchParams({ token: refresh }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok && res.status !== 400)
      throw new Failure(
        "Revocation failed. Retry or revoke in Google settings.",
      );
    return "";
  }
  const token = (
    await exchange({ grant_type: "refresh_token", refresh_token: refresh })
  ).access_token;
  if (typeof token !== "string" || !token)
    throw new Failure("Reconnect Gmail", 401);
  return token as string;
}
type Mail = {
  id: string;
  threadId: string;
  labelIds?: string[];
  internalDate: string;
  sizeEstimate?: number;
  payload: Part & { headers: Header[] };
};
function eligible(m: Mail, email: string, thread: string) {
  if (
    m.threadId !== thread ||
    !m.payload?.headers ||
    !Number.isSafeInteger(+m.internalDate) ||
    +m.internalDate <= 0 ||
    m.labelIds?.some((l) =>
      [
        "SENT",
        "DRAFT",
        "SPAM",
        "TRASH",
        "CATEGORY_PROMOTIONS",
        "CATEGORY_SOCIAL",
        "CATEGORY_FORUMS",
      ].includes(l),
    )
  )
    return false;
  const h = m.payload.headers,
    from = header(h, "from"),
    subject = header(h, "subject");
  if (
    h.filter((x) => x.name.toLowerCase() === "from").length !== 1 ||
    header(h, "list-unsubscribe") ||
    header(h, "list-id") ||
    /\b(?:dmarc|dkim)=fail\b/i.test(header(h, "authentication-results")) ||
    !subject ||
    isSensitiveEmail(subject) ||
    unsafeInstruction(subject)
  )
    return false;
  if (
    /\b(?:your (?:order|receipt|invoice|statement|appointment|prescription|test results|lab results|medical|verification code|security code|otp)|reset your password|password reset (?:link|code|request)|sign[- ]in (?:alert|code)|bank statement|transaction alert|order (?:confirmation|receipt)|new login detected|security alert|account activity alert|billing statement|your (?:flight|package|shipment|report is ready|bank account|account balance)|patient portal|family reunion|birthday invitation|newsletter|one.time (?:password|code)|payment (?:receipt|received))\b/i.test(
      subject,
    )
  )
    return false;
  return (
    (from.match(/^[^<>,;]*<([^<>]+)>$/)?.[1] || from).toLowerCase() === email
  );
}
async function metadata(token: string, thread: string, email: string) {
  const { messages } = await call(
    gmail +
      "threads/" +
      encodeURIComponent(thread) +
      "?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=List-Unsubscribe&metadataHeaders=List-Id&metadataHeaders=Authentication-Results&fields=messages(id,threadId,labelIds,internalDate,sizeEstimate,payload/headers)",
    token,
  );
  return ((messages || []) as Mail[]).filter((m) => eligible(m, email, thread));
}
function project(w: Workspace, pid: string) {
  const p = w.projects.find((x) => x.id === pid && !x.archived);
  const email = w.clients
    .find((c) => c.id === p?.clientId && !c.archived)
    ?.email.trim()
    .toLowerCase();
  if (!p || !email || !z.email().safeParse(email).success)
    throw new Failure("Set an active client email in Clients first");
  return { p, email };
}
function exclusive(w: Workspace, p: Project, t: string) {
  return !w.projects.some(
    (x) =>
      x.id !== p.id &&
      (x.gmail?.threads.includes(t) ||
        x.messages.some((m) => m.channel === "Gmail" && m.thread === t)),
  );
}
function bound(w: Workspace, pid: string, t: string) {
  const { p, email } = project(w, pid);
  if (
    !p.gmail?.threads.includes(t) ||
    p.gmail.email !== email ||
    !exclusive(w, p, t)
  )
    throw new Failure("Link this client thread to the project first", 403);
  return { p, email, key: p.gmail.connection };
}
export async function conversations(id: string, pid: string) {
  const w = await load(id),
    { p, email } = project(w, pid),
    token = await grant(id);
  const result = await call(
    gmail +
      "threads?maxResults=15&fields=threads(id)&q=" +
      encodeURIComponent("from:" + email + " -in:spam -in:trash"),
    token,
  );
  const rows: { id: string; title: string }[] = [];
  const threads = (result.threads || []) as { id: string }[];
  for (let i = 0; i < threads.length; i += 5) {
    const batch = await Promise.all(
      threads.slice(i, i + 5).map(async ({ id: t }) => {
        if (!exclusive(w, p, t)) return;
        const last = (await metadata(token, t, email)).at(-1);
        if (last)
          return {
            id: t,
            title: header(last.payload.headers, "subject").slice(0, 180),
          };
      }),
    );
    for (const item of batch) if (item) rows.push(item);
  }
  return rows;
}
export async function associate(
  id: string,
  pid: string,
  t: string,
  link: boolean,
) {
  const w = await load(id),
    { p, email } = project(w, pid);
  if (link) {
    if (!exclusive(w, p, t))
      throw new Failure("Thread belongs to another project", 409);
    const { key } = await connection(id);
    if (!(await metadata(await grant(id, false, key), t, email)).length)
      throw new Failure("No eligible messages");
    const old =
      p.gmail?.connection === key && p.gmail.email === email
        ? p.gmail.threads
        : [];
    p.gmail = { connection: key, email, threads: [...new Set([...old, t])] };
  } else if (p.gmail) {
    p.gmail.threads = p.gmail.threads.filter((x) => x !== t);
    if (!p.gmail.threads.length) delete p.gmail;
  }
  record(w, p, link ? "Gmail thread linked" : "Gmail thread detached", false);
  await save(id, w);
  return link ? "Linked" : "Detached";
}
export async function choices(id: string, pid: string, t: string) {
  const w = await load(id),
    { email, key } = bound(w, pid, t);
  return (await metadata(await grant(id, false, key), t, email))
    .filter(
      (m) =>
        !w.projects.some((x) =>
          x.messages.some((y) => y.external === "gmail:" + t + ":" + m.id),
        ),
    )
    .map((m) => ({
      id: m.id,
      title:
        new Date(+m.internalDate).toISOString() +
        " · " +
        header(m.payload.headers, "subject").slice(0, 180),
    }));
}
export async function sync(id: string, pid: string, t: string, mid: string) {
  const w = await load(id),
    { p, email, key } = bound(w, pid, t);
  const external = "gmail:" + t + ":" + mid;
  if (w.projects.some((x) => x.messages.some((m) => m.external === external)))
    throw new Failure("Message already imported", 409);
  const token = await grant(id, false, key);
  const selected = (await metadata(token, t, email)).find((m) => m.id === mid);
  if (!selected || (selected.sizeEstimate || 0) > 8388608)
    throw new Failure("Message ineligible or too large");
  async function recheck() {
    const fresh = await load(id);
    if (
      fresh.rev !== w.rev ||
      bound(fresh, pid, t).key !== key ||
      (await connection(id)).key !== key
    )
      throw new Failure("Access changed. Refresh the project.", 409);
  }
  await recheck();
  const m: Mail = await call(
    gmail +
      "messages/" +
      encodeURIComponent(mid) +
      "?format=full&fields=id,threadId,labelIds,internalDate,payload",
    token,
  );
  if (
    m.id !== mid ||
    !eligible(m, email, t) ||
    header(m.payload.headers, "subject") !==
      header(selected.payload.headers, "subject")
  )
    throw new Failure("Message no longer eligible");
  const text = plain(m.payload)
    .split(
      /^(?:\s*>|On .+wrote:|[- ]+Original Message[- ]+|[- ]+Forwarded message[- ]+|From: .+@|-- $)/im,
    )[0]
    .trim();
  if (
    !text ||
    text.length > 30000 ||
    isSensitiveEmail(text) ||
    unsafeInstruction(text)
  )
    throw new Failure(
      "Unsupported or sensitive message. Paste a reviewed excerpt manually.",
    );
  await recheck();
  ingest(w, p, text, "Gmail", false, external, await analyse(w, p, text));
  Object.assign(p.messages.at(-1)!, {
    sender: email,
    thread: t,
    at: Number(m.internalDate),
    subject: header(m.payload.headers, "subject"),
    reference: header(m.payload.headers, "message-id"),
  });
  record(w, p, "Gmail sync · 1 imported", false);
  await recheck();
  await save(id, w);
  return 1;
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
    if (
      p.archived ||
      !p.gmail?.threads.includes(last.thread) ||
      p.gmail.email !== last.sender.toLowerCase() ||
      !z.email().safeParse(last.sender).success
    )
      throw new Failure("No authorised Gmail thread", 403);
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
      ...(last.reference && /^<[^<>\s]+@[^<>\s]+>$/.test(last.reference)
        ? ["In-Reply-To: " + last.reference, "References: " + last.reference]
        : []),
      "Content-Type: text/plain; charset=utf-8",
      "",
      text,
    ].join("\r\n");
    const mail = await gmailReply(
      await grant(id, false, p.gmail.connection),
      last.thread,
      raw,
    );
    return "gmail:" + last.thread + ":" + mail.id;
  }
  if (channel === "WhatsApp") {
    if (p.archived || last.invalidWindow)
      throw new Failure("Invalid reply window");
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
function gmailReply(token: string, threadId: string, rawMime: string) {
  return call(gmail + "messages/send", token, {
    threadId,
    raw: Buffer.from(rawMime).toString("base64url"),
  });
}
const graph = () =>
  "https://graph.facebook.com/" + env.META_GRAPH_VERSION + "/";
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
  if (
    !template &&
    (!Number.isSafeInteger(lastInbound) ||
      lastInbound > Date.now() ||
      Date.now() - lastInbound >= 86400000)
  )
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
  const bytes = await bounded(res.body, 8388608);
  if (!audioFormat(bytes)) throw new Failure("Invalid audio");
  return bytes.buffer;
}
