import { beforeEach, it, vi, expect } from "vitest";
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { POST } from "../../src/app/api/webhooks/whatsapp/route";
import { whatsappReply } from "../../src/services/connectors";
import { create, init } from "../../src/lib/engine";
const db = vi.hoisted(() => ({ load: vi.fn(), from: vi.fn() }));
vi.mock("../../src/services/store", async (orig) => ({
  ...(await orig<typeof import("../../src/services/store")>()),
  admin: () => db,
  load: db.load,
  env: {
    META_APP_SECRET: "unit",
    WHATSAPP_PHONE_NUMBER_ID: "111",
    WHATSAPP_ACCESS_TOKEN: "test",
  },
}));
const sender = "123456789",
  id = crypto.randomUUID(),
  queue = vi.fn();
function setup() {
  const w = init(),
    p = create(w, "Web", "Alice");
  w.clients[0].phone = sender;
  db.load.mockResolvedValue(w);
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => ({ data: { workspace_id: id, project_id: p.id } }),
    upsert: queue,
  };
  db.from.mockReturnValue(query);
  return { w, p };
}
function post(valid = true) {
  const body = JSON.stringify({
    entry: [
      {
        changes: [
          {
            value: {
              metadata: { phone_number_id: "111" },
              messages: [
                {
                  id: "msg",
                  from: sender,
                  type: "text",
                  text: { body: "Login" },
                  extra: "ignored",
                },
              ],
            },
          },
        ],
      },
    ],
  });
  return POST(
    new NextRequest("http://localhost/api/webhooks/whatsapp", {
      method: "POST",
      body,
      headers: {
        "x-hub-signature-256": valid
          ? "sha256=" + createHmac("sha256", "unit").update(body).digest("hex")
          : "wrong",
      },
    }),
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  queue.mockResolvedValue({ error: null });
});
it("rejects invalid signatures before looking up a project", async () => {
  expect((await post(false)).status).toBe(403);
  expect(db.from).not.toHaveBeenCalled();
});
it("accepts only the active saved phone and queues minimal message fields", async () => {
  const { p, w } = setup();
  p.archived = true;
  await post();
  expect(queue).not.toHaveBeenCalled();
  p.archived = false;
  w.clients[0].phone = "987654321";
  await post();
  expect(queue).not.toHaveBeenCalled();
  w.clients[0].phone = sender;
  expect((await post()).ok).toBe(true);
  expect(queue).toHaveBeenCalledTimes(1);
  expect(queue.mock.calls[0][0].payload.message.extra).toBeUndefined();
  expect(queue.mock.calls[0][0].payload.pid).toBe(p.id);
});
it("rejects invalid and future reply windows", () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({})),
  );
  try {
    for (const at of [NaN, Date.now() + 60000, Date.now() - 86400000])
      expect(() => whatsappReply("Hi", at, sender)).toThrow();
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
it("does not acknowledge retries for missing or foreign jobs", async () => {
  const { POST: retry } = await import("../../src/app/api/jobs/route");
  const store = await import("../../src/services/store");
  const mock = vi
    .spyOn(store, "identity")
    .mockResolvedValue({
      id,
      actor: id,
      role: "owner",
      email: "test@example.org",
    });
  const query = {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    select: vi.fn(async () => ({ data: [] })),
  };
  db.from.mockReturnValue(query);
  try {
    const result = await retry(
      new NextRequest("http://localhost/api/jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ retry: crypto.randomUUID() }),
      }),
    );
    expect(result.status).toBe(409);
    expect(query.eq).toHaveBeenCalledWith("workspace_id", id);
    expect(query.eq).toHaveBeenCalledWith("status", "failed");
  } finally {
    mock.mockRestore();
  }
});
