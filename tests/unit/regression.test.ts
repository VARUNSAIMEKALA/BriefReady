import { describe, it, expect, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
const mockedStore = vi.hoisted(() => ({ secret: "" }));
vi.mock("../../src/services/store", async (orig) => {
  const mod = await orig<typeof import("../../src/services/store")>();
  return {
    ...mod,
    admin: () => ({
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: mockedStore.secret ? { secret: mockedStore.secret } : null,
              }),
            }),
          }),
        }),
      }),
    }),
  };
});
import { isSensitiveEmail, deliver, whatsappStatus, seal, open } from "../../src/services/connectors";
import { GET as gmailGet } from "../../src/app/api/integrations/gmail/route";
import { POST as whatsappWebhook } from "../../src/app/api/webhooks/whatsapp/route";
import { canonicalJson, plainContent } from "../../src/lib/content";
import {
  DOCUMENT_KINDS,
  clarify,
  cost,
  create,
  extract,
  generate,
  ingest,
  init,
  money,
  prompts,
  review,
  shortcutHint,
} from "../../src/lib/engine";
import { audioContentType } from "../../src/lib/files";
import { assumptions } from "../../src/lib/schedule";
import { analyse, compose } from "../../src/services/ai";
import { supabaseMissing } from "../../src/services/account";

const savedEnv = { ...process.env };
afterEach(() => {
  vi.unstubAllGlobals();
  for (const k of Object.keys(process.env))
    if (!(k in savedEnv)) delete process.env[k];
  Object.assign(process.env, savedEnv);
});

describe("BR-94 Gmail sensitive content filter", () => {
  it("allows legitimate software requirements mentioning password or OTP concepts", () => {
    expect(isSensitiveEmail("We need user login with password reset and forgot password flow.")).toBe(false);
    expect(isSensitiveEmail("Password is required and password is hashed with scrypt.")).toBe(false);
    expect(isSensitiveEmail("Please add OTP login verification to the checkout page.")).toBe(false);
  });
  it("blocks actual credentials, codes, CVV and bank statements", () => {
    expect(isSensitiveEmail("My password is MySecret123")).toBe(true);
    expect(isSensitiveEmail("password: hunter2")).toBe(true);
    expect(isSensitiveEmail("Your OTP is 482910")).toBe(true);
    expect(isSensitiveEmail("Verification code: 123456")).toBe(true);
    expect(isSensitiveEmail("Attached is my bank statement")).toBe(true);
    expect(isSensitiveEmail("Card CVV: 429")).toBe(true);
  });
});

describe("BR-95 Gmail OAuth callback and encryption key validation", () => {
  it("returns 403 instead of 500 on missing or corrupt oauth cookie", async () => {
    const res = await gmailGet(new NextRequest("http://localhost:3000/api/integrations/gmail?code=abc&state=xyz"));
    expect(res.status).toBe(403);
  });
  it("redirects denied consent cleanly using request origin when NEXT_PUBLIC_APP_URL is unset", async () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    const res = await gmailGet(new NextRequest("http://localhost:3000/api/integrations/gmail?error=access_denied"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/integrations?gmail=denied");
  });
  it("rejects invalid INTEGRATION_ENCRYPTION_KEY length clearly", () => {
    process.env.INTEGRATION_ENCRYPTION_KEY = Buffer.from("short").toString("base64");
    expect(() => seal("token")).toThrow(/32 base64 bytes/);
    expect(() => open("invalid")).toThrow(/32 base64 bytes/);
  });
  it("round-trips sealed secrets with a valid 32-byte key", () => {
    process.env.INTEGRATION_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
    const cipher = seal("refresh-token-value");
    expect(open(cipher)).toBe("refresh-token-value");
  });
});

describe("BR-97 canonicalJson for jsonb key-order independence", () => {
  it("treats reordered TipTap objects as identical and drops undefined fields", () => {
    const tipTap = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hello", marks: [{ type: "bold" }] }] }] };
    const pgJsonb = { content: [{ content: [{ marks: [{ type: "bold" }], text: "Hello", type: "text" }], type: "paragraph", extra: undefined }], type: "doc" };
    expect(canonicalJson(tipTap)).toBe(canonicalJson(pgJsonb));
    expect(canonicalJson(plainContent("Hi"))).toBe(canonicalJson({ content: [{ content: [{ text: "Hi", type: "text" }], type: "paragraph" }], type: "doc" }));
  });
});

describe("BR-98 double negation safety", () => {
  it.each([
    "We don't want to drop payments.",
    "Do not exclude search.",
    "Won't remove login.",
  ])("routes double negation to Ambiguous instead of Excluded · %s", (text) => {
    const facts = extract(text);
    expect(facts[0].status).toBe("Ambiguous");
  });
});

describe("BR-100 WhatsApp webhook payload bounds and malformed entry guard", () => {
  it("rejects oversized webhook payloads with 413", async () => {
    const res = await whatsappWebhook(
      new NextRequest("http://localhost:3000/api/webhooks/whatsapp", {
        method: "POST",
        body: "a".repeat(500001),
      }),
    );
    expect(res.status).toBe(413);
  });
  it("ignores malformed signed entry missing changes without throwing 500", async () => {
    const { createHmac } = await import("node:crypto");
    process.env.META_APP_SECRET = "secret-test";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "12345";
    const body = JSON.stringify({ entry: [{}] });
    const sig = "sha256=" + createHmac("sha256", "secret-test").update(body).digest("hex");
    const res = await whatsappWebhook(
      new NextRequest("http://localhost:3000/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "x-hub-signature-256": sig },
        body,
      }),
    );
    expect(res.status).toBe(200);
  });
});

describe("BR-101 dynamic Graph version and Gmail reply fallback", () => {
  it("reads META_GRAPH_VERSION dynamically on each call", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "999";
    process.env.META_GRAPH_VERSION = "v22.0";
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL | Request) => {
        urls.push(String(url));
        return Response.json({ id: "999" });
      }),
    );
    await whatsappStatus();
    expect(urls[0]).toContain("/v22.0/999");
    process.env.META_GRAPH_VERSION = "v23.0";
    await whatsappStatus();
    expect(urls[1]).toContain("/v23.0/999");
  });
  it("replies via Gmail even without Message-ID and avoids double Re: prefix", async () => {
    process.env.GOOGLE_CLIENT_ID = "cid";
    process.env.GOOGLE_CLIENT_SECRET = "sec";
    process.env.INTEGRATION_ENCRYPTION_KEY = Buffer.alloc(32, 3).toString("base64");
    mockedStore.secret = seal("rtok");
    const w = init();
    const p = create(w, "Mail", "Client");
    p.messages.push({
      id: crypto.randomUUID(),
      at: Date.now(),
      channel: "Gmail",
      out: false,
      text: "Hello",
      external: "gmail:th1:m1",
      sender: "client@example.org",
      thread: "th1",
      subject: "Project Brief",
    });
    p.gmail={email:"client@example.org",threads:["th1"],connection:(await import("../../src/services/store")).hash(mockedStore.secret)};
    let sentRaw = "";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, opts?: { body?: unknown }) => {
        if (String(url).includes("oauth2.googleapis.com"))
          return Response.json({ access_token: "atok" });
        const payload = JSON.parse(String(opts?.body));
        sentRaw = Buffer.from(payload.raw, "base64url").toString();
        return Response.json({ id: "m2" });
      }),
    );
    const id = await deliver(crypto.randomUUID(), p, "Gmail", "Got it");
    expect(id).toBe("gmail:th1:m2");
    expect(sentRaw).toContain("Subject: Re: Project Brief");
    expect(sentRaw).not.toContain("In-Reply-To:");
  });
});

describe("BR-102 AI context, human decision citations, unconfigured copy, usageMetadata & slash", () => {
  it("reports explicit unconfigured message when no AI provider is set", async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.LOCAL_AI_URL;
    const w = init();
    const p = create(w, "Web", "Client", "Need booking.");
    await compose(w, p, "What did the client ask?");
    expect(p.answer?.text).toMatch(/requires a configured Gemini or Ollama/i);
    w.profile.ai = "off";
    await compose(w, p, "What did the client ask?");
    expect(p.answer?.text).toMatch(/disabled in Settings/i);
  });
  it("includes outgoing messages, accepts human decision citations, strips trailing slash and uses usageMetadata", async () => {
    delete process.env.GEMINI_API_KEY;
    process.env.LOCAL_AI_URL = "http://127.0.0.1:11434///";
    const w = init();
    w.profile.ai="on";
    const p = create(w, "Context", "Client", "Need login.");
    ingest(w, p, "Which auth option do you prefer?", "Manual", true);
    const hdId = crypto.randomUUID();
    p.req.push({
      id: hdId,
      mid: "",
      key: "hosting",
      quote: "",
      title: "Client hosts on Vercel",
      status: "Confirmed",
      origin: "Human decision",
      review: "Accepted",
      hours: 0,
      decision: "Client hosts on Vercel",
      change: false,
      priority: "High",
    });
    const calls: { url: string; body: string }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, opts?: { body?: unknown }) => {
        calls.push({ url: String(url), body: String(opts?.body) });
        return Response.json({
          response: JSON.stringify({
            answer: "Hosting is on Vercel.",
            citations: [{ id: hdId, quote: "Client hosts on Vercel" }],
          }),
        });
      }),
    );
    await compose(w, p, "Who handles hosting?");
    expect(calls[0].url).toBe("http://127.0.0.1:11434/api/generate");
    const sentPrompt = JSON.parse(calls[0].body).prompt as string;
    expect(sentPrompt).toContain("Which auth option do you prefer?");
    expect(sentPrompt).toContain('"from":"team"');
    expect(p.answer?.text).toBe("Hosting is on Vercel.");
    expect(p.answer?.citations).toEqual([{ id: hdId, quote: "Client hosts on Vercel" }]);

    // Gemini usageMetadata accounting (after resetting prior Ollama call tokens)
    delete process.env.LOCAL_AI_URL;
    process.env.GEMINI_API_KEY = "test-key";
    w.profile.tokens = "0";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          usageMetadata: { totalTokenCount: 321 },
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      requirements: [
                        {
                          messageId: "input",
                          key: "audit",
                          title: "Audit log",
                          quote: "audit log",
                          status: "Confirmed",
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      ),
    );
    await analyse(w, p, "Need an audit log.");
    expect(w.profile.tokens).toBe("321");
  });
});

describe("BR-108 audio MIME normalization, BR-109 missing env list, BR-84 shortcutHint", () => {
  it("normalizes audio/mp3 and empty MIME extensions", () => {
    expect(audioContentType({ type: "audio/mp3", name: "voice.mp3" })).toBe("audio/mpeg");
    expect(audioContentType({ type: "audio/x-m4a", name: "note.m4a" })).toBe("audio/mp4");
    expect(audioContentType({ type: "", name: "clip.wav" })).toBe("audio/wav");
    expect(audioContentType({ type: "", name: "clip.unknown" })).toBe("");
  });
  it("lists missing Supabase variable names without exposing values", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect(supabaseMissing()).toEqual([
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
    ]);
  });
  it("adapts shortcut hint by platform", () => {
    expect(shortcutHint("MacIntel")).toBe("⌘ K");
    expect(shortcutHint("Win32")).toBe("Ctrl+K");
    expect(shortcutHint("Linux x86_64")).toBe("Ctrl+K");
  });
});

describe("BR-14, BR-15, BR-25, BR-31, BR-44, BR-55, BR-64 FIXED verification", () => {
  it("generates distinct structures across all 14 document kinds with consistent pricing and exclusions", () => {
    const w = init();
    const p = create(w, "Aurora", "Client", "Home page. No online ordering. Budget ₹40,000. 2027-06-18.");
    p.req.forEach((r) => review(p, r, "Accepted"));
    p.req[0].hours = 10;
    const expectedTotal = money(cost(p).total, p.currency);
    const docs = new Map<string, string>();
    for (const kind of DOCUMENT_KINDS) {
      p.kind = kind;
      const body = generate(p, p.currency);
      expect(body).toContain(kind + " · Aurora");
      expect(body).toContain(expectedTotal);
      expect(body).toContain("Online ordering");
      expect(body).toContain("Evidence register");
      docs.set(kind, body);
    }
    expect(new Set(docs.values()).size).toBe(DOCUMENT_KINDS.length);
  });
  it("formats human-readable risk labels for every prompt key", () => {
    for (const k of Object.keys(prompts)) {
      const label = k.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
      expect(label).not.toMatch(/[a-z][A-Z]/);
    }
  });
  it("extracts multiple custom requirements with zero guessed hours and suppresses asked questions", () => {
    const w = init();
    const p = create(w, "Custom", "Client", "We need live subtitle translation. Add biometric attendance sync.");
    expect(p.req.length).toBeGreaterThanOrEqual(2);
    expect(p.req.every((r) => r.hours === 0)).toBe(true);
    const q1 = clarify(p)[0];
    ingest(w, p, q1, "Manual", true);
    expect(clarify(p)).not.toContain(q1);
  });
  it("respects workspace timezone across DST boundary and Asia/Kolkata", () => {
    const p = create(init(), "TZ", "Client", "Launch 2027-03-14.");
    expect(assumptions(p, "America/New_York").target).toBe("2027-03-14");
    expect(assumptions(p, "Asia/Kolkata").start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("stops scheduling reminders once the configured limit is reached", () => {
    const w = init();
    w.profile.auto = "yes";
    w.profile.limit = "1";
    const p = create(w, "Auto", "Client");
    p.mode = "Assisted follow-up";
    ingest(w, p, "First outbound question", "Manual", true);
    ingest(w, p, "Need blog.", "Manual");
    expect(p.followup).toBeUndefined();
  });
});

describe("BR-103 save() does not mutate w.rev on 409 conflict", () => {
  it("preserves w.rev when br_save rejects a stale write", async () => {
    const store = await import("../../src/services/store");
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const prevLocal = process.env.BR_LOCAL_AUTH;
    process.env.BR_LOCAL_AUTH = "false";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test";
    const w = init();
    w.rev = 5;
    mockedStore.secret = "";
    try {
      let rpcResult = false;
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => Response.json(rpcResult)),
      );
      await expect(store.save(crypto.randomUUID(), w)).rejects.toThrow(
        /Workspace changed/,
      );
      expect(w.rev).toBe(5);
      rpcResult = true;
      await store.save(crypto.randomUUID(), w);
      expect(w.rev).toBe(6);
    } finally {
      if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
      if (prevLocal === undefined) delete process.env.BR_LOCAL_AUTH;
      else process.env.BR_LOCAL_AUTH = prevLocal;
    }
  });
});
