import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { APIRequestContext } from "@playwright/test";
const complete =
  "Home page. No online ordering. Budget ₹45,000. Launch 18 June 2027. Client handles hosting. Acceptance criteria signed off.";
const credentials = () => ({
  email: crypto.randomUUID() + "@example.com",
  password: crypto.randomUUID(),
});
async function signup(request: APIRequestContext) {
  expect(
    (
      await request.post("/api/auth", {
        data: { op: "signup", ...credentials() },
      })
    ).ok(),
  ).toBeTruthy();
  const w = (
    await (
      await request.post("/api/workspace", { data: { op: "read" } })
    ).json()
  ).data;
  expect(w.projects).toHaveLength(0);
  return w;
}
test("account lifecycle", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page
      .getByText(name, { exact: true })
      .filter({ visible: true })
      .first()
      .click();
  await page.goto("/");
  const login = credentials();
  await page.getByRole("link", { name: "Sign in" }).click();
  await click("Create account");
  await expect(page.getByRole("button", { name: "Sign up" })).toBeVisible();
  await page.getByLabel("Email").fill(login.email);
  await page.locator("[name=password]").fill(login.password);
  await click("Sign up");
  for (let i = 1; i <= 5; i++) {
    await expect(
      page.getByText("Set up your workspace · " + i + "/6"),
    ).toBeVisible();
    await click("Continue");
  }
  await click("Save profile");
  await expect(page.getByText("Create your first project ↗")).toBeVisible();
  await click("New project");
  await page.getByLabel("Project name").fill("Willow");
  await page.getByLabel("Client name").fill("Mira");
  await page
    .getByLabel("Client message")
    .fill("Home page. No online ordering.");
  await click("Create & analyse");
  await expect(page.locator("mark")).toHaveText("Home");
  await click("Accept");
  await expect(page.getByText(/Confirmed · Accepted/)).toBeVisible();
  await page.locator(".review .item").last().click();
  await click("Accept");
  await expect(page.getByText(/Excluded · Accepted/)).toBeVisible();
  await click("Review reply in inbox ↗");
  await click("Generate questions");
  await expect(
    page.getByLabel("Message", { exact: true }).filter({ visible: true }),
  ).toHaveValue(/budget/);
  await click("Import");
  const message = page
    .getByLabel("Message", { exact: true })
    .filter({ visible: true });
  await message.fill(
    "Budget ₹45,000. Launch 18 June 2027. Client handles hosting. Acceptance criteria signed off.",
  );
  await click("Import & analyse");
  await expect(message).toHaveValue("");
  await click("Review requirements ↗");
  for (let i = 2; i < 6; i++) {
    const row = page.locator(".review .item").nth(i);
    await row.click();
    await click("Accept");
    await expect(row).toContainText("Accepted");
  }
  await click("estimation");
  await click("Open simulator ↗");
  await click("Save scenario");
  await expect(page.getByText(/Load Scenario 1/)).toBeVisible();
  await expect(page.getByLabel(/Client budget/)).toHaveValue("45000");
  await expect(page.getByLabel(/Target date/)).toHaveValue("2027-06-18");
  await click("documents");
  await click("Generate document");
  await expect(page.locator(".ProseMirror")).toContainText("Willow");
  for (const format of ["Markdown", "DOCX", "PDF"]) {
    const download = page.waitForEvent("download");
    await click(format);
    const file = await download;
    expect(file.suggestedFilename()).toMatch(
      /^Willow-Project-Brief-v[0-9]+\.(pdf|docx|md)$/,
    );
    expect(await file.failure()).toBeNull();
  }
  await click("Continue to approvals →");
  await click("Create approval link");
  const url = page.url();
  await click("Open client review ↗");
  await click("Approve scope");
  await expect(page.getByText(/Version .*Approved/)).toBeVisible();
  await page.goto(url);
  await click("Plan tasks ↗");
  await click("Generate tasks");
  await expect(page.getByLabel("Stage for Home page")).toBeVisible();
  await page.getByLabel("Stage for Home page").selectOption("Testing");
  await expect(page.getByLabel("Stage for Home page")).toHaveValue("Testing");
  await click("history");
  await expect(page.getByText(/Project replay/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Tasks generated from/)).toBeVisible();
  const tab = await page.context().newPage();
  await tab.goto("/dashboard");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(tab).toHaveURL(/login/);
  await page.getByLabel("Email").fill(login.email);
  await page.locator("[name=password]").fill(login.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByText("Willow", { exact: false }).first(),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("access control, stale approvals and optimistic writes", async ({
  request,
  browser,
}) => {
  const post = async (data: object) => request.post("/api/workspace", { data });
  expect((await post({ op: "read" })).status()).toBe(401);
  const clean = await signup(request);
  const { data: w } = await (
      await post({
        op: "create",
        name: "Security",
        client: "Test",
        text: "Need login.",
        rev: clean.rev,
      })
    ).json(),
    pid = w.projects[0].id;
  const other = await browser.newContext();
  const isolated = await signup(other.request);
  expect(
    (
      await other.request.post("/api/workspace", {
        data: { op: "archive", pid, rev: isolated.rev },
      })
    ).status(),
  ).toBe(404);
  expect(
    (
      await other.request.post("/api/export", {
        data: { format: "PDF", text: "Fake", label: "Approved" },
      })
    ).status(),
  ).toBe(400);
  expect((await post({ op: "share", pid, rev: w.rev })).status()).toBe(400);
  const { data: d } = await (
    await post({ op: "share", pid, rev: w.rev, fields: { review: "draft" } })
  ).json();
  const token = d.projects[0].links[0].token;
  expect(
    (
      await other.request.post("/api/review", {
        data: { token, state: "Approved" },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await post({ op: "message", pid, rev: d.rev, text: "Add a gallery" })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await post({ op: "message", pid, rev: d.rev, text: "Stale write" })
    ).status(),
  ).toBe(409);
  expect(
    (
      await other.request.post("/api/review", {
        data: { token, state: "Approved" },
      })
    ).status(),
  ).toBe(409);
  await other.close();
});
test("responsive public experience and accessibility", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [1280, 800],
    [1024, 768],
    [768, 1024],
    [430, 932],
    [390, 844],
    [360, 800],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
});
test("approved scope survives the Juniper reversal", async ({ request }) => {
  const post = async (data: object) => {
    const res = await request.post("/api/workspace", { data });
    expect(res.ok()).toBeTruthy();
    return (await res.json()).data;
  };
  const clean = await signup(request);
  let w = await post({
    op: "create",
    rev: clean.rev,
    name: "Juniper",
    client: "Test",
    text: complete,
  });
  const pid = w.projects[0].id;
  for (const r of w.projects[0].req)
    w = await post({
      op: "review",
      id: r.id,
      pid,
      rev: w.rev,
      text: "Accepted",
    });
  const d = await post({ op: "share", pid, rev: w.rev }),
    a = d.projects[0].links[0];
  const accept = await request.post("/api/review", {
    data: { token: a.token, state: "Approved" },
  });
  expect(accept.ok()).toBeTruthy();
  expect((await accept.json()).data.excluded).toContain("Online ordering");
  const v = await post({ op: "read" });
  const n = await post({
    op: "message",
    pid,
    rev: v.rev,
    text: "Launch on 18 June 2027. Can we add online ordering after all?",
  });
  const change = n.projects[0].req.find((r: { change: boolean }) => r.change);
  expect(change.status).toBe("Ambiguous");
  const premature = await request.post("/api/workspace", {
    data: { op: "review", pid, rev: n.rev, id: change.id, text: "Accepted" },
  });
  expect(premature.status()).toBe(400);
  const updated = await post({
    op: "review",
    fields: { decision: "Online ordering" },
    pid,
    rev: n.rev,
    id: change.id,
    text: "Accepted",
  });
  expect(updated.projects[0].links[0].req).toEqual(a.req);
  const tasks = await post({ op: "tasks", pid, rev: updated.rev });
  expect(
    tasks.projects[0].tasks.map((t: { title: string }) => t.title),
  ).not.toContain("Online ordering");
  const invalid = await request.post("/api/workspace", {
    data: { op: "share", pid, rev: tasks.rev },
  });
  expect(invalid.status()).toBe(400);
});
async function prepare(request: APIRequestContext) {
  const first = await signup(request);
  const post = async (data: object) => {
    const res = await request.post("/api/workspace", { data });
    expect(res.status(), await res.text()).toBe(200);
    return (await res.json()).data;
  };
  const w = await post({
    op: "profile",
    fields: { onboarded: "yes" },
    rev: first.rev,
  });
  const created = await post({
    op: "create",
    name: "Field test",
    client: "Independent",
    text: "Home page.",
    rev: w.rev,
  });
  return { post, rev: created.rev, pid: created.projects[0].id };
}
test("editor autosaves formatting and clearing, then restores a version", async ({
  page,
}) => {
  const { pid, post, rev } = await prepare(page.request);
  await post({ op: "generate", rev, pid });
  await page.goto("/projects/" + pid + "/documents");
  const editor = page.locator(".ProseMirror");
  await expect(editor).toContainText("Field test");
  await editor.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Revised document");
  await page.keyboard.press("Control+a");
  await page.getByRole("button", { name: "Bold", exact: true }).click();
  await expect(page.getByText("Document library · 2 versions")).toBeVisible();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.locator(".sheet span").first()).toHaveCSS(
    "font-weight",
    "700",
  );
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await editor.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Backspace");
  await expect(page.getByText("Document library · 3 versions")).toBeVisible();
  await page.reload();
  await expect(editor).toHaveText("");
  await page.getByText("Document library · 3 versions").click();
  await page
    .locator("details button")
    .filter({ hasText: "v2" })
    .first()
    .click();
  await expect(editor).toContainText("Revised document");
  await page.getByLabel("Document type").selectOption("Quotation");
  await page.getByRole("button", { name: "Generate document" }).click();
  await expect(editor).toContainText("Quotation");
  const {
    projects: [p],
  } = await post({ op: "read" });
  expect(new Set(p.documents.map((d: { id: string }) => d.id)).size).toEqual(2);
  expect(p.documents[1].doc).toBe("Revised document");
});
test("client records, roles, automation, draft review feedback and revocation", async ({
  request,
}) => {
  const { pid, post, rev } = await prepare(request);
  const first = await post({ op: "read" });
  const id = first.clients[0].id;
  const changed = await post({
    op: "client",
    id,
    rev,
    name: "Updated",
    fields: { email: "test@example.org" },
  });
  expect(changed.projects[0].client).toBe("Updated");
  const linked = await post({
    op: "create",
    id,
    name: "Second",
    client: "Updated",
    rev: changed.rev,
  });
  expect(linked.clients).toHaveLength(1);
  expect(linked.projects[0].clientId).toEqual(id);
  const archived = await post({
    op: "client",
    id,
    name: "Updated",
    rev: linked.rev,
    fields: { archived: "yes" },
  });
  expect(archived.clients[0].archived).toBe(true);
  const settings = await post({
    op: "profile",
    rev: archived.rev,
    fields: { auto: "yes", followHours: "2", currency: "USD" },
  });
  expect(settings.projects[1].currency).toBe("INR");
  const mode = await post({
    op: "mode",
    pid,
    text: "Assisted follow-up",
    rev: settings.rev,
  });
  const incoming = await post({
    op: "message",
    pid,
    channel: "WhatsApp",
    text: "Need booking.",
    rev: mode.rev,
  });
  expect(incoming.projects[1].followup.due).toBeGreaterThan(
    Date.now() + 7100000,
  );
  const manual = await post({
    op: "mode",
    pid,
    text: "Manual",
    rev: incoming.rev,
  });
  expect(manual.projects[1].followup).toBeUndefined();
  const share = await post({
    op: "share",
    pid,
    rev: manual.rev,
    fields: { review: "draft" },
  });
  const token = share.projects[1].links[0].token;
  const review = await request.post("/api/review", {
    data: { token, state: "Changes requested", comment: "Need login." },
  });
  expect(review.ok()).toBe(true);
  const feedback = await post({ op: "read" });
  expect(feedback.projects[1].req.at(-1).key).toBe("login");
  await post({ op: "revoke", pid, rev: feedback.rev, id: token });
  expect(
    (await request.post("/api/review", { data: { token } })).status(),
  ).toBe(410);
  expect(
    (
      await request.post("/api/workspace", {
        data: { op: "read" },
        headers: { "x-workspace": crypto.randomUUID() },
      })
    ).status(),
  ).toBe(403);
});
test("responsive signed-in routes and empty organiser", async ({ page }) => {
  await page.goto("/#organise");
  await page
    .locator("#organise textarea")
    .first()
    .fill("Need login and no payments.");
  await page.getByRole("button", { name: "Organise request" }).click();
  await expect(page.getByLabel("Editable project brief")).toHaveValue(/login/);
  const { pid } = await prepare(page.request);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of [
    "dashboard",
    "analytics",
    "clients",
    "integrations",
    "notifications",
    "automations",
    "settings",
    "assistant",
    "inbox",
    "simulator",
    ...[
      "requirements",
      "scope",
      "estimation",
      "history",
      "dependencies",
      "risks",
      "approvals",
      "documents",
      "tasks",
    ].map((t) => "projects/" + pid + "/" + t),
  ]) {
    await page.goto("/" + path);
    await page.locator(".workspace").waitFor();
    for (const width of [360, 768, 1366]) {
      await page.setViewportSize({ width, height: 824 });
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(true)),
            ),
          ),
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect.soft(overflow, path + " at " + width).toBeLessThanOrEqual(width);
    }
  }
  expect(errors).toEqual([]);
  const invalid = await page.goto("/projects/" + pid + "/nonexistent");
  expect(invalid?.status()).toBe(404);
});
test("scanned PDF, page limit and appending files", async ({ page }) => {
  const { pid } = await prepare(page.request);
  await page.goto("/inbox/" + pid);
  const input = page
    .getByLabel("Message", { exact: true })
    .filter({ visible: true });
  await input.fill("Unsaved");
  const file = page.locator("input[type=file]").filter({ visible: true });
  await file.setInputFiles({
    name: "input.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Need login"),
  });
  await expect(input).toHaveValue("Unsaved\nNeed login");
  const maker = await page.context().newPage();
  await maker.setContent(
    "<style>div{break-after:page}</style>" + "<div>Page</div>".repeat(51),
  );
  await file.setInputFiles({
    name: "limit.pdf",
    mimeType: "application/pdf",
    buffer: await maker.pdf(),
  });
  await expect(page.getByText(/PDF exceeds 50/)).toBeVisible();
  await expect(input).toHaveValue("Unsaved\nNeed login");
  await maker.setContent('<canvas width="700" height="150"></canvas>');
  await maker.evaluate(() => {
    const ctx = document.querySelector("canvas")!.getContext("2d")!;
    ctx.font = "bold 56px sans-serif";
    ctx.fillText("Project brief", 30, 90);
  });
  const { Document, Packer, Paragraph } = await import("docx");
  const word = await Packer.toBuffer(
    new Document({ sections: [{ children: [new Paragraph("अनुरोध అభ్యర్థన")] }] }),
  );
  await file.setInputFiles({
    name: "brief.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: word,
  });
  await expect(input).toHaveValue(/अनुरोध అభ్యర్థన/);
  const image = await maker.locator("canvas").screenshot();
  await file.setInputFiles({
    name: "screen.png",
    mimeType: "image/png",
    buffer: image,
  });
  await expect(input).toHaveValue(/Project brief/i, { timeout: 35000 });
  const buffer = await maker.pdf();
  await page
    .getByLabel("OCR language")
    .filter({ visible: true })
    .selectOption("tel+eng");
  await file.setInputFiles({
    name: "scan.pdf",
    mimeType: "application/pdf",
    buffer,
  });
  await expect(input).toHaveValue(/OCR.*\n.*Project brief/i, {
    timeout: 35000,
  });
});
test("interrupted and delayed reads recover without account loss", async ({
  page,
}) => {
  const { pid, rev } = await prepare(page.request);
  await page.route("**/api/workspace", (route) => route.abort(), { times: 1 });
  await page.goto("/dashboard");
  await expect(page.getByText("Retry")).toBeVisible();
  await page.route(
    "**/api/workspace",
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    },
    { times: 1 },
  );
  await page.getByText("Retry").click();
  await expect(page.locator(".metrics")).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.locator("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toBeHidden();
  const resp = await page.request.post("/api/workspace", {
    data: { op: "price", pid, rev, pricing: { rate: 0 } },
  });
  expect(resp.status()).toBe(400);
  expect((await page.request.post("/api/worker")).status()).toBe(403);
  const audio = await page.request.post("/api/transcribe", {
    headers: { "Content-Type": "audio/wav" },
    data: Buffer.from("invalid"),
  });
  expect(audio.status()).toBe(403);
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
});
test("archived pipeline, channel filters, dependency decisions and shared inputs", async ({
  page,
}) => {
  const { post, rev, pid } = await prepare(page.request);
  const initial = await post({ op: "read" });
  const a = await post({
    op: "review",
    id: initial.projects[0].req[0].id,
    pid,
    text: "Accepted",
    rev,
  });
  const b = await post({
    op: "message",
    pid,
    channel: "Gmail",
    text: "Add payments.",
    rev: a.rev,
  });
  const dep = await post({
    op: "dependency",
    pid,
    id: b.projects[0].req.at(-1).id,
    text: "Confirmed",
    rev: b.rev,
  });
  expect(Object.values(dep.projects[0].reviewedDeps)).toContain("Confirmed");
  const c = await post({
    op: "profile",
    rev: dep.rev,
    fields: { currency: "USD", timezone: "America/New_York" },
  });
  const second = await post({
    op: "create",
    rev: c.rev,
    name: "Other project",
    client: "Somebody",
    text: "Home page.",
  });
  const d = await post({
    op: "review",
    rev: second.rev,
    pid: second.projects[0].id,
    id: second.projects[0].req[0].id,
    text: "Accepted",
  });
  await page.goto("/dashboard");
  await expect(page.locator(".metrics")).toContainText("₹6,600");
  await expect(page.locator(".metrics")).toContainText("$6,600");
  await expect(
    page.locator(".brief a").filter({ hasText: "Field test" }),
  ).toHaveAttribute("href", "/projects/" + pid + "/conversations");
  await page.goto("/inbox/" + pid);
  await page
    .getByLabel("Channel", { exact: true })
    .filter({ visible: true })
    .selectOption("Gmail");
  await expect(page.locator(".panels a.chosen")).toContainText("Independent");
  await expect(page.locator(".panels")).not.toContainText("Somebody");
  await post({ op: "archive", rev: d.rev, pid });
  await page.goto("/dashboard");
  await expect(page.locator(".metrics")).toContainText("$6,600");
  await expect(page.locator(".metrics")).not.toContainText("₹");
});
test("settings sub-routes, dark theme axe, analytics counts, scenario round-trip and conflict recovery", async ({
  page,
}) => {
  const { post, rev, pid } = await prepare(page.request);
  const initial = await post({ op: "read" });
  const a = await post({
    op: "review",
    id: initial.projects[0].req[0].id,
    pid,
    text: "Accepted",
    rev,
  });
  await post({ op: "generate", rev: a.rev, pid });

  // Settings sub-routes render distinct sections and show AI limits
  await page.goto("/settings/profile");
  await expect(page.getByText("Personal details")).toBeVisible();
  await expect(page.getByText("Security & data")).toBeHidden();
  await page.goto("/settings/preferences");
  const consent = page.getByRole("checkbox", {
    name: /I consent to processing/,
  });
  await expect(consent).not.toBeChecked();
  await consent.click();
  await expect(consent).toBeChecked();
  await page.reload();
  await expect(consent).toBeChecked();
  await consent.click();
  await expect(consent).not.toBeChecked();
  await page.goto("/settings/usage");
  await expect(page.getByText(/AI requests · 0 \/ 30/)).toBeVisible();
  await page.goto("/settings/security");
  await expect(page.getByRole("button", { name: "Export data" })).toBeVisible();

  // Separate Gmail and WhatsApp cards on Integrations
  await page.goto("/integrations");
  const gmailCard = page.locator(".card", {
    has: page.getByRole("heading", { name: "Gmail", exact: true }),
  });
  const waCard = page.locator(".card", {
    has: page.getByRole("heading", { name: "WhatsApp Business", exact: true }),
  });
  await expect(gmailCard).toBeVisible();
  await expect(waCard).toBeVisible();
  await expect(gmailCard).not.toContainText("WhatsApp Business");

  // Dark theme toggle persists html[data-theme="dark"] and passes Axe
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const darkAxe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    darkAxe.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  await page.getByRole("button", { name: "Toggle theme" }).click();

  // Analytics route counts and period selector
  await page.goto("/analytics");
  await expect(page.getByText("Approved projects · 0 / 1")).toBeVisible();
  await expect(page.getByText("Manual").locator("..")).toContainText("1");
  await page.getByLabel("Activity period").selectOption("7");
  await expect(page.getByText("Approved projects · 0 / 1")).toBeVisible();

  // Requirements/Scope filter buttons operate without error
  await page.goto("/projects/" + pid + "/requirements");
  for (const label of [
    "Pending",
    "Accepted",
    "Rejected",
    "Replaced",
    "Future",
    "Clarify",
    "Negotiate",
    "Ambiguous",
    "Excluded",
    "All",
  ]) {
    await page.getByRole("button", { name: label, exact: true }).click();
  }

  // Full named scenario save, reload, load, and delete round-trip
  await page.goto("/simulator/" + pid);
  await page.getByLabel("Scenario name").fill("Rush launch");
  await page
    .getByLabel("Holidays · YYYY-MM-DD, comma separated")
    .fill("2027-01-26");
  await page.getByLabel("Hourly rate").fill("1500");
  await page.getByRole("button", { name: "Save scenario" }).click();
  await expect(page.getByText(/Load Rush launch/)).toBeVisible();
  await page.reload();
  await page.getByText(/Load Rush launch/).click();
  await expect(page.getByLabel("Hourly rate")).toHaveValue("1500");
  await expect(
    page.getByLabel("Holidays · YYYY-MM-DD, comma separated"),
  ).toHaveValue("2027-01-26");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete Rush launch" }).click();
  await expect(page.getByText(/Load Rush launch/)).toBeHidden();

  // Editor extended marks & concurrent revision conflict preserves unsaved text
  await page.goto("/projects/" + pid + "/documents");
  const editor = page.locator(".ProseMirror");
  await editor.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Unsaved local edit");
  await expect(page.getByRole("button", { name: "Underline" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Strike" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Code" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Redo" })).toBeVisible();
  const latest = await post({ op: "read" });
  await post({
    op: "message",
    pid,
    rev: latest.rev,
    text: "Concurrent client update.",
  });
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toContainText(
    /Save failed|Project changed/,
  );
  await expect(editor).toContainText("Unsaved local edit");
  await expect(
    page.getByRole("button", { name: "Copy unsaved text" }),
  ).toBeVisible();
});
