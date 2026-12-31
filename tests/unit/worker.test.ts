import { it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../../src/app/api/worker/route";
import { create, init } from "../../src/lib/engine";
const route = vi.hoisted(() => vi.fn(async () => true));
vi.mock("../../src/services/whatsapp", () => ({ routed: route }));
const db = vi.hoisted(() => ({
  rpc: vi.fn(async () => ({ data: 0 })),
  from: vi.fn(),
  save: vi.fn(),
  load: vi.fn(),
}));
vi.mock("../../src/services/store", () => ({
  admin: () => db,
  env: { CRON_SECRET: "test" },
  load: db.load,
  save: db.save,
  ok: Response.json,
  fail: () => Response.json({ error: true }, { status: 500 }),
}));
vi.mock("../../src/services/connectors", () => ({ media: vi.fn() }));
vi.mock("../../src/services/ai", () => ({ analyse: async () => [] }));
const req = () =>
  new NextRequest("http://localhost/api/worker", {
    headers: { authorization: "Bearer test" },
  });
beforeEach(() => vi.clearAllMocks());
it("rejects unauthenticated worker access", async () => {
  expect(
    (await POST(new NextRequest("http://localhost/api/worker"))).status,
  ).toBe(403);
  expect(db.from).not.toHaveBeenCalled();
});
it.each([0, 2])(
  "handles failures after %i previous attempts and releases expired leases",
  async (attempts) => {
    const updates: { status: string; last_error: string }[] = [];
    const q = {
      update: vi.fn((v) => {
        updates.push(v);
        return q;
      }),
      lt: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      select: vi.fn((fields) => (fields === "id" ? { data: [{}] } : q)),
      limit: () => ({
        data: [{ id: "job", attempts, payload: { pid: "missing" } }],
      }),
    };
    db.from.mockReturnValue(q);
    db.load.mockResolvedValue(init());
    expect((await POST(req())).status).toBe(200);
    expect(updates.map((x) => x.status)).toEqual([
      "queued",
      "failed",
      "running",
      attempts === 2 ? "failed" : "queued",
    ]);
    expect(updates[0].last_error).toBe("Lease expired");
    expect(db.save).not.toHaveBeenCalled();
  },
);
it("processes retried texts only once", async () => {
  const w = init(),
    p = create(w, "Test", "Client");
  const job = {
    id: "job",
    attempts: 1,
    external_id: "unique",
    payload: {
      pid: p.id,
      message: { from: "sender", timestamp: 1000, text: { body: "Login" } },
    },
  };
  const q = {
    update: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    select: vi.fn((fields) => (fields === "id" ? { data: [{}] } : q)),
    limit: () => ({ data: [job] }),
  };
  db.from.mockReturnValue(q);
  db.load.mockResolvedValue(w);
  for (let i = 0; i < 2; i++) expect((await POST(req())).status).toBe(200);
  expect(p.messages).toHaveLength(1);
  expect(p.messages[0]).toMatchObject({
    sender: "sender",
    channel: "WhatsApp",
    at: 1000000,
  });
});
it("guards invalid timestamps and deduplicates replayed status/media events", async () => {
  const w = init(),
    p = create(w, "Media", "Client");
  const mediaJob = {
    id: "job-media",
    attempts: 0,
    external_id: "wa-img-1:in",
    payload: {
      pid: p.id,
      message: { from: "sender", type: "image" },
    },
  };
  const textJob = {
    id: "job-text",
    attempts: 0,
    external_id: "wa-txt-1:in",
    payload: {
      pid: p.id,
      message: {
        from: "sender",
        timestamp: "not-a-number",
        text: { body: "Hi" },
      },
    },
  };
  const makeQuery = (job: object) => {
    const q = {
      update: vi.fn().mockReturnThis(),
      lt: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      select: vi.fn((fields) => (fields === "id" ? { data: [{}] } : q)),
      limit: () => ({ data: [job] }),
    };
    return q;
  };
  db.load.mockResolvedValue(w);
  db.from.mockReturnValue(makeQuery(mediaJob));
  await POST(req());
  const eventCountAfterFirst = w.events.length;
  await POST(req());
  expect(w.events.length).toBe(eventCountAfterFirst);

  db.from.mockReturnValue(makeQuery(textJob));
  await POST(req());
  expect(Number.isFinite(p.messages.at(-1)!.at)).toBe(true);
  expect(p.messages.at(-1)!.invalidWindow).toBe(true);
  const revoked = makeQuery({ ...textJob, external_id: "another" });
  db.from.mockReturnValue(revoked);
  route.mockResolvedValueOnce(false);
  db.save.mockClear();
  await POST(req());
  expect(revoked.update).toHaveBeenCalledWith(
    expect.objectContaining({ status: "cancelled", payload: {} }),
  );
  expect(db.save).not.toHaveBeenCalled();
  expect(p.messages).toHaveLength(1);
});
it.each(["lost", "failure", "late status"])(
  "rechecks job attempts and handles %s",
  async (scenario) => {
    const w = init(),
      p = create(w, "Test", "Client");
    p.messages.push({
      id: "out",
      channel: "WhatsApp",
      text: "Hi",
      out: true,
      external: "remote",
      delivery: "read",
      at: 1,
    });
    const job = {
      id: "job",
      attempts: 1,
      external_id: "remote:delivered",
      payload: {
        pid: p.id,
        message: {
          id: "remote",
          status: "delivered",
          recipient_id: "123456789",
        },
      },
    };
    const query = {
      update: vi.fn().mockReturnThis(),
      lt: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      select: vi.fn((fields: string) =>
        fields !== "id"
          ? query
          : scenario === "failure"
            ? { error: Error("unavailable") }
            : { data: scenario === "lost" ? [] : [{}] },
      ),
      limit: () => ({ data: [job] }),
    };
    db.from.mockReturnValue(query);
    db.load.mockResolvedValue(w);
    expect((await POST(req())).status).toBe(scenario === "failure" ? 500 : 200);
    expect(query.eq).toHaveBeenCalledWith("attempts", 1);
    expect(query.lte).toHaveBeenCalledTimes(2);
    if (scenario === "late status") {
      expect(p.messages[0].delivery).toBe("read");
      expect(db.save).toHaveBeenCalledOnce();
    } else expect(db.load).not.toHaveBeenCalled();
  },
);
