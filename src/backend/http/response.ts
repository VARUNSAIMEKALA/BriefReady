import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export class Failure extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

const limits = new Map<string, number>();

export function check(req: NextRequest) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    throw new Failure("Forbidden", 403);
  if (Number(req.headers.get("content-length")) > 500000)
    throw new Failure("Input too large", 413);
  const now = Date.now();
  if (limits.size > 10000)
    for (const [ip, until] of limits) if (until < now) limits.delete(ip);
  const key = req.headers.get("x-forwarded-for") || "local";
  const next = Math.max(limits.get(key) || 0, now) + 150;
  if (next > now + 30000) throw new Failure("Slow down and retry", 429);
  limits.set(key, next);
}

export async function jsonBody(req: NextRequest, maxBytes = 500000) {
  const reader = req.body?.getReader();
  if (!reader) throw new Failure("Missing input");
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > maxBytes) {
      await reader.cancel();
      throw new Failure("Input too large", 413);
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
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
