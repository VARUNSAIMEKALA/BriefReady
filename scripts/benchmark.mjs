import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import {
  create,
  init,
  ingest,
  review,
  generate,
  uid,
} from "../src/lib/engine.ts";
import { chromium } from "playwright";
const dir = mkdtempSync(join(tmpdir(), "br-performance-")),
  port = 3219;
const app = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-p",
    String(port),
    "-H",
    "127.0.0.1",
  ],
  {
    env: {
      ...process.env,
      BR_LOCAL_AUTH: "true",
      BR_LOCAL_DIR: dir,
      NEXT_PUBLIC_SUPABASE_URL: "",
      GEMINI_API_KEY: "",
      LOCAL_AI_URL: "",
    },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
const base = "http://127.0.0.1:" + port;
let browser;
try {
  for await (const chunk of app.stdout) {
    if (chunk.toString().includes("Ready")) break;
  }
  assert.equal(app.exitCode, null);
  const headers = { "Content-Type": "application/json" };
  const signup = await fetch(base + "/api/auth", {
    method: "POST",
    headers,
    body: JSON.stringify({
      op: "signup",
      email: uid() + "@example.com",
      password: uid(),
    }),
  });
  assert(signup.ok);
  headers.Cookie = signup.headers.get("set-cookie").split(";")[0];
  const db = new DatabaseSync(dir + "/accounts.sqlite");
  const account = db.prepare("select id from accounts").get();
  const w = init();
  w.rev = 1;
  w.profile = {
    name: "QA",
    currency: "INR",
    timezone: "UTC",
    onboarded: "yes",
  };
  const started = performance.now();
  for (let j = 0; j < 25; j++) {
    const p = create(
      w,
      "Project " + j,
      "Client " + j,
      "Home page. Need login. Budget ₹50000.",
    );
    p.req.forEach((r) => review(p, r, "Accepted"));
    for (let i = 0; i < 60; i++)
      ingest(
        w,
        p,
        "Update " + i + " for project " + j + ". Need login.",
        "Manual",
        false,
        uid(),
        [],
      );
  }
  const p = w.projects[0];
  for (let i = 0; i < 2500; i++)
    p.messages.push({
      id: uid(),
      channel: "Gmail",
      at: Date.now(),
      text: "Request " + i + " " + "scope and clarification ".repeat(10),
      out: false,
    });
  ingest(
    w,
    p,
    Array.from({ length: 250 }, (_, i) => "Add custom module " + i + ".").join(
      "\n",
    ),
    "Document",
  );
  p.req.forEach((r) => review(p, r, "Accepted"));
  p.doc = generate(p, p.currency);
  const data = JSON.stringify(w);
  const ms = () => Math.round(performance.now());
  console.log({
    projects: w.projects.length,
    messages: w.projects.reduce((s, x) => s + x.messages.length, 0),
    largest: p.messages.length,
    requirements: p.req.length,
    doc: p.doc.length,
    bytes: Buffer.byteLength(data),
    prepareMs: ms() - Math.round(started),
  });
  db.prepare("insert into workspace values(?,1,?)").run(account.id, data);
  db.close();
  const api = async (data) => {
    const t = ms();
    const res = await fetch(base + "/api/workspace", {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });
    await res.arrayBuffer();
    return [res.status, ms() - t];
  };
  const check = ms();
  const refresh = await fetch(base + "/api/workspace", {
    method: "POST",
    headers,
    body: JSON.stringify({
      op: "read",
      id: account.id,
      fields: { role: "owner" },
      rev: 1,
    }),
  });
  const response = await refresh.text();
  assert(JSON.parse(response).data.unchanged);
  console.log({
    unchangedBytes: Buffer.byteLength(response),
    unchangedMs: ms() - check,
  });
  const rows = [];
  for (let i = 0; i < 5; i++)
    rows.push(
      ...(await Promise.all(
        Array.from({ length: 4 }, () => api({ op: "read" })),
      )),
    );
  assert(rows.every((r) => r[0] === 200));
  const times = rows.map((r) => r[1]).sort((a, b) => a - b);
  const writes = await Promise.all(
    Array.from({ length: 6 }, () => api({ op: "seen", rev: 1, pid: p.id })),
  );
  assert.equal(writes.filter((r) => r[0] === 409).length, 5);
  assert.equal(writes.filter((r) => r[0] === 200).length, 1);
  console.log({ reads: times, medianMs: times[9], p95Ms: times[18], writes });
  const executablePath = [
    process.env.CHROMIUM_PATH,
    "/usr/bin/chromium",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].find((candidate) => candidate && existsSync(candidate));
  browser = await chromium.launch({
    executablePath,
  });
  const page = await browser.newPage();
  await page
    .context()
    .addCookies([
      { url: base, name: "br-session", value: headers.Cookie.split("=")[1] },
    ]);
  const t = ms();
  await page.goto(base + "/dashboard");
  await page.locator(".metrics").waitFor();
  console.log({
    dashboardMs: ms() - t,
    paint: await page.evaluate(() =>
      performance
        .getEntriesByType("paint")
        .map((e) => [e.name, Math.round(e.startTime)]),
    ),
  });
  const t2 = ms();
  await page.goto(base + "/inbox/" + p.id);
  await page.locator(".bubble").first().waitFor();
  console.log({ inboxMs: ms() - t2 });
} finally {
  await browser?.close();
  if (app.exitCode === null) {
    app.kill();
    await once(app, "exit");
  }
}
