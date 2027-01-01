import { describe, expect, it, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { inflateRawSync } from "node:zlib";
import {
  DOCUMENT_KINDS,
  create,
  humanLabel,
  init,
  openQuestions,
  safeHttpsUrl,
  shortcutHint,
} from "../../src/shared/engine";
import { canonicalJson } from "../../src/shared/content";
import {
  missingSupabaseVars,
  supabaseConfigured,
} from "../../src/backend/config/env";
import { audioContentType } from "../../src/frontend/lib/files";
import { isSensitiveEmail } from "../../src/backend/services/connectors";
import { render } from "../../src/backend/services/render";
import { GET as healthGET } from "../../src/app/api/health/route";
import { POST as jobsPOST } from "../../src/app/api/jobs/route";
import { POST as gmailPOST } from "../../src/app/api/integrations/gmail/route";

function readZipEntry(zip: Buffer, targetName: string): string {
  let offset = 0;
  while (offset + 30 <= zip.length) {
    if (zip.readUInt32LE(offset) !== 0x04034b50) break;
    const method = zip.readUInt16LE(offset + 8);
    const compressedSize = zip.readUInt32LE(offset + 18);
    const nameLen = zip.readUInt16LE(offset + 26);
    const extraLen = zip.readUInt16LE(offset + 28);
    const name = zip
      .subarray(offset + 30, offset + 30 + nameLen)
      .toString("utf8");
    const start = offset + 30 + nameLen + extraLen;
    const payload = zip.subarray(start, start + compressedSize);
    if (name === targetName) {
      return method === 8
        ? inflateRawSync(payload).toString("utf8")
        : payload.toString("utf8");
    }
    offset = start + compressedSize;
  }
  return "";
}

describe("Shared helpers and upgrades", () => {
  it("exports all 14 document kinds and human-readable labels", () => {
    expect(DOCUMENT_KINDS).toHaveLength(14);
    expect(DOCUMENT_KINDS).toContain("Software Requirements Specification");
    expect(humanLabel("menuOwner")).toBe("Menu Owner");
    expect(humanLabel("contactType")).toBe("Contact Type");
  });

  it("formats platform keyboard shortcut hints", () => {
    expect(shortcutHint("MacIntel")).toBe("⌘ K");
    expect(shortcutHint("Win32")).toBe("Ctrl+K");
    expect(shortcutHint("")).toBe("Ctrl+K");
  });

  it("allows only HTTPS URLs in safeHttpsUrl", () => {
    expect(safeHttpsUrl("https://lh3.googleusercontent.com/a/photo")).toBe(
      "https://lh3.googleusercontent.com/a/photo",
    );
    expect(safeHttpsUrl("http://example.com/a.png")).toBe("");
    expect(safeHttpsUrl("javascript:alert(1)")).toBe("");
    expect(safeHttpsUrl("not a url")).toBe("");
    expect(safeHttpsUrl(null)).toBe("");
  });

  it("filters dismissed questions without mutating base questions()", () => {
    const w = init(false);
    const p = create(w, "Cafe", "Mira", "Home page and Menu page.");
    p.dismissedQuestions = ["budget", "hosting"];
    const open = openQuestions(p);
    expect(open).not.toContain("budget");
    expect(open).not.toContain("hosting");
    expect(open).toContain("acceptance");
  });

  it("serializes JSON deterministically regardless of key order", () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(
      canonicalJson({ a: { c: 3, d: 2 }, b: 1 }),
    );
    expect(canonicalJson({ a: 1, b: undefined })).toBe(canonicalJson({ a: 1 }));
  });

  it("normalizes audio MIME types and extensions", () => {
    expect(audioContentType({ type: "audio/mp3", name: "note.mp3" })).toBe(
      "audio/mpeg",
    );
    expect(audioContentType({ type: "audio/x-m4a", name: "call.m4a" })).toBe(
      "audio/mp4",
    );
    expect(audioContentType({ type: "", name: "clip.WEBM" })).toBe("audio/webm");
    expect(audioContentType({ type: "", name: "bad.exe" })).toBe("");
  });

  it("flags sensitive emails while sparing technical requirement phrases", () => {
    expect(isSensitiveEmail("Your OTP is 482910")).toBe(true);
    expect(isSensitiveEmail("Password: secretValue123")).toBe(true);
    expect(
      isSensitiveEmail("We need password reset and password hashing."),
    ).toBe(false);
  });
});

describe("Supabase env diagnostics", () => {
  const saved = {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    pub: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    svc: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  afterEach(() => {
    for (const [envKey, val] of [
      ["NEXT_PUBLIC_SUPABASE_URL", saved.url],
      ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", saved.pub],
      ["SUPABASE_SERVICE_ROLE_KEY", saved.svc],
    ] as const) {
      if (val === undefined) delete process.env[envKey];
      else process.env[envKey] = val;
    }
  });

  it("reports missing Supabase variable names without exposing values", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect(supabaseConfigured()).toBe(false);
    expect(missingSupabaseVars()).toEqual([
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
    ]);
  });
});

describe("Rich PDF and DOCX rendering", () => {
  const rich = {
    type: "doc" as const,
    content: [
      {
        type: "paragraph" as const,
        content: [
          { type: "text" as const, text: "Scope ", marks: [{ type: "bold" as const }] },
          { type: "text" as const, text: "item ", marks: [{ type: "italic" as const }] },
          { type: "text" as const, text: "note", marks: [{ type: "underline" as const }] },
        ],
      },
      {
        type: "paragraph" as const,
        content: [
          { type: "text" as const, text: "Old ", marks: [{ type: "strike" as const }] },
          { type: "text" as const, text: "₹12,000 ", marks: [{ type: "code" as const }] },
        ],
      },
    ],
  };

  it("renders rich DOCX containing formatting tags and rupee symbol", async () => {
    const buf = Buffer.from(await render("fallback", "Draft", "DOCX", rich));
    const xml = readZipEntry(buf, "word/document.xml");
    expect(xml).toContain("<w:b");
    expect(xml).toContain("<w:i");
    expect(xml).toContain("<w:u");
    expect(xml).toContain("<w:strike");
    expect(xml).toContain("Courier New");
    expect(xml).toContain("₹12,000");
  });

  it("renders rich PDF replacing rupee glyph with INR and preserving text", async () => {
    const pdfBuf = Buffer.from(await render("fallback", "Draft", "PDF", rich));
    expect(pdfBuf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = pdfjs.getDocument({ data: new Uint8Array(pdfBuf) });
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const textContent = await page.getTextContent();
    const extracted = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ");
    await task.destroy();
    expect(extracted).toContain("Scope");
    expect(extracted).toContain("INR 12,000");
  });
});

describe("API guards and health diagnostics", () => {
  it("reports health readiness fields including missingSupabase and googleAuth", async () => {
    const res = healthGET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty("supabase");
    expect(body.data).toHaveProperty("missingSupabase");
    expect(body.data).toHaveProperty("googleAuth");
    expect(body.data).toHaveProperty("aiLimits");
  });

  it("rejects unauthenticated requests to /api/jobs and /api/integrations/gmail", async () => {
    const jobsReq = new NextRequest("http://localhost:3000/api/jobs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify({}),
    });
    const gmailReq = new NextRequest(
      "http://localhost:3000/api/integrations/gmail",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify({ op: "status" }),
      },
    );
    expect((await jobsPOST(jobsReq)).status).toBe(401);
    expect((await gmailPOST(gmailReq)).status).toBe(401);
  });
});
