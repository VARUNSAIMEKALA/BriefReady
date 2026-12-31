import { vi, it, beforeEach, afterEach, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as workspace } from "../../src/app/api/workspace/route";
import { POST as review } from "../../src/app/api/review/route";
import { POST as transcribe } from "../../src/app/api/transcribe/route";
import { POST as auth } from "../../src/app/api/auth/route";
import { init, create, ingest } from "../../src/lib/engine";
import { hash } from "../../src/services/store";
import { seal } from "../../src/services/connectors";
import sharp from "sharp";
const db = vi.hoisted(() => ({
  account: vi.fn(),
  load: vi.fn(),
  save: vi.fn(),
  maybeSingle: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  signInWithOAuth: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  getUser: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      maybeSingle: db.maybeSingle,
    }),
  }),
}));
vi.mock("../../src/services/account", () => ({
  local: () => false,
  account: db.account,
  sessionClient: () => ({ auth: db }),
  supabaseReady: () => true,
}));
vi.mock("../../src/services/store", async (orig) => ({
  ...(await orig<typeof import("../../src/services/store")>()),
  load: db.load,
  save: db.save,
  admin: () => ({
    from: () => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      maybeSingle: db.maybeSingle,
    }),
    storage: { from: () => db },
  }),
}));
const owner = crypto.randomUUID(),
  sender = "client@example.org";
const req = (data: object, headers = {}) =>
  new NextRequest("http://localhost/api/test", {
    method: "POST",
    body: JSON.stringify(data),
    headers: { "content-type": "application/json", ...headers },
  });
const network = vi.fn();
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost");
  vi.stubEnv(
    "INTEGRATION_ENCRYPTION_KEY",
    Buffer.alloc(32, 1).toString("base64"),
  );
  vi.stubGlobal("fetch", network);
  db.account.mockResolvedValue({ id: owner, email: "owner@example.org" });
  db.save.mockImplementation(async (id, w) => {
    w.rev++;
  });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("isolates Google login from Gmail scopes and requires a session for password reset", async () => {
  db.signInWithOAuth.mockResolvedValue({
    data: { url: "https://accounts.google.com" },
  });
  expect((await auth(req({ op: "google" }))).ok).toBe(true);
  expect(db.signInWithOAuth.mock.calls[0][0].options.scopes).toBeUndefined();
  db.signUp.mockResolvedValue({ data: { session: null } });
  const data = { email: sender, password: "test-only-password" };
  expect(
    (await (await auth(req({ op: "signup", ...data }))).json()).data.next,
  ).toBeUndefined();
  db.resetPasswordForEmail.mockResolvedValue({});
  await auth(req({ op: "forgot-password", email: sender }));
  expect(db.resetPasswordForEmail).toHaveBeenCalledWith(sender, {
    redirectTo: "http://localhost/auth/callback?reset=1",
  });
  db.getUser.mockResolvedValue({ data: { user: null } });
  expect((await auth(req({ op: "reset-password", ...data }))).status).toBe(401);
});
it("denies missing sessions, other origins, invalid memberships and viewer mutations", async () => {
  const team = { "x-workspace": crypto.randomUUID() };
  db.account.mockResolvedValueOnce(null);
  expect((await workspace(req({ op: "read" }))).status).toBe(401);
  expect(
    (
      await workspace(
        req({ op: "read" }, { origin: "https://other.example.org" }),
      )
    ).status,
  ).toBe(403);
  for (const role of ["viewer", "owner", "unknown"]) {
    db.maybeSingle.mockResolvedValue({ data: { role } });
    expect((await workspace(req({ op: "create" }, team))).status).toBe(403);
  }
  expect(db.load).not.toHaveBeenCalled();
});
it("requires recipient and owner approval, reserves before sending, prevents replay", async () => {
  const w = init(),
    p = create(w, "Web", "Client"),
    secret = seal("refresh");
  w.clients[0].email = sender;
  db.load.mockResolvedValue(w);
  db.maybeSingle.mockResolvedValue({ data: { secret } });
  ingest(w, p, "Login", "Gmail", false, "gmail:abc:def");
  p.gmail = { connection: hash(secret), threads: ["abc"], email: sender };
  const last = p.messages[0];
  Object.assign(last, { thread: "abc", sender });
  const args = {
    op: "send",
    id: last.id,
    pid: p.id,
    channel: "Gmail",
    text: "Please confirm",
    rev: w.rev,
  };
  for (const fields of [
    {},
    { approved: "yes", recipient: "other@example.org" },
  ])
    expect((await workspace(req({ ...args, fields }))).status).toBe(409);
  expect(network).not.toHaveBeenCalled();
  network
    .mockResolvedValueOnce(Response.json({ access_token: "test" }))
    .mockResolvedValueOnce(Response.json({ id: "sent" }));
  const fields = { approved: "yes", recipient: sender };
  expect((await workspace(req({ ...args, fields }))).ok).toBe(true);
  expect(db.save.mock.invocationCallOrder[0]).toBeLessThan(
    network.mock.invocationCallOrder[0],
  );
  expect(p.messages.at(-1)?.external).toBe("gmail:abc:sent");
  expect((await workspace(req({ ...args, fields, rev: w.rev }))).status).toBe(
    409,
  );
  expect(network).toHaveBeenCalledTimes(2);
});
it("rejects truncated images and cleans up a new upload after failed persistence", async () => {
  const w = init(),
    p = create(w, "Web", "Client"),
    token = owner + "." + "a".repeat(64);
  p.links.push({
    ...p,
    projectName: "Shared",
    clientName: "Original",
    token,
    state: "Pending",
    time: 0,
    comment: "",
    expires: Date.now() + 60000,
  });
  db.load.mockResolvedValue(w);
  const input = { state: "Changes requested", comment: "Change", token };
  const preview = await (await review(req({ token }))).json();
  expect(preview.data.client).toBe("Original");
  expect((await review(req({ ...input, asset: "iVBORw0KGgo=" }))).status).toBe(
    400,
  );
  expect(db.upload).not.toHaveBeenCalled();
  db.upload.mockResolvedValue({});
  db.remove.mockResolvedValue({});
  db.save.mockRejectedValue(Error("private storage error"));
  const asset = (
    await sharp({
      create: { width: 10, height: 10, channels: 3, background: "red" },
    })
      .png()
      .toBuffer()
  ).toString("base64");
  const result = await review(req({ ...input, asset }));
  expect(result.status).toBe(500);
  expect(await result.text()).not.toContain("private storage error");
  expect(db.remove).toHaveBeenCalledWith([db.upload.mock.calls[0][0]]);
});
it("checks audio bytes and returns only validated transcripts", async () => {
  vi.stubEnv("LOCAL_TRANSCRIPTION_URL", "http://localhost:8000/transcribe");
  const wav = (data: string) =>
    new NextRequest("http://localhost/api/transcribe", {
      method: "POST",
      headers: { "content-type": "audio/wav" },
      body: data,
    });
  expect((await transcribe(wav("invalid"))).status).toBe(400);
  expect(network).not.toHaveBeenCalled();
  network.mockResolvedValue(
    Response.json({ text: "Project", private: "test" }),
  );
  expect(await (await transcribe(wav("RIFF0000WAVEpayload"))).json()).toEqual({
    text: "Project",
  });
});
