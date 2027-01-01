import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("demo lifecycle", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page
      .getByText(name, { exact: true })
      .filter({ visible: true })
      .first()
      .click();
  await page.goto("/");
  await page
    .getByRole("link", { name: /Explore live demo/ })
    .first()
    .click();
  await expect(page.getByText(/Good .*Varun/)).toBeVisible();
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
  await click("Simulate client reply");
  await click("Import & analyse");
  await click("1 scope change ↗");
  await click("Reject");
  await expect(page.getByText("No matching decisions.")).toBeVisible();
  await click("requirements");
  await page.locator(".review .item").filter({ hasText: "18 June" }).click();
  await click("Accept");
  await expect(page.getByText(/Confirmed · Accepted/)).toHaveCount(2);
  await click("estimation");
  await click("Open simulator ↗");
  await click("Save scenario");
  await expect(page.locator(".compareTable")).toContainText("Scenario 1");
  await click("documents");
  await click("Generate document");
  await expect(page.locator(".ProseMirror")).toContainText("Willow");
  for (const format of ["Markdown", "DOCX", "PDF"]) {
    const download = page.waitForEvent("download");
    await click(format);
    expect(await (await download).failure()).toBeNull();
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
  await click("Settings");
  page.once("dialog", (d) => d.accept());
  await click("Reset demo");
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible();
  await click("Projects");
  await expect(page.getByText("Juniper Café Website")).toBeVisible();
  await expect(page.getByText("Willow")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("access control, stale approvals and optimistic writes", async ({
  request,
  browser,
}) => {
  const post = async (data: object) => request.post("/api/workspace", { data });
  expect((await post({ op: "read" })).status()).toBe(401);
  const { data: w } = await (await post({ op: "demo" })).json(),
    pid = w.projects[0].id;
  const other = await browser.newContext();
  await other.request.post("/api/workspace", { data: { op: "demo" } });
  expect(
    (
      await other.request.post("/api/workspace", {
        data: { op: "archive", pid, rev: w.rev },
      })
    ).status(),
  ).toBe(404);
  const { data: d } = await (
    await post({ op: "share", pid, rev: w.rev })
  ).json();
  const token = d.projects[0].links[0].token;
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
  const w = await post({ op: "demo" }),
    pid = w.projects[0].id;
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
  const updated = await post({
    op: "review",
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

test("landing page connects client messages, source quotes and estimates", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("link", { name: "Product", exact: true }).click();
  await expect(page.getByRole("navigation")).toBeHidden();
  await page
    .getByLabel("Sample project")
    .selectOption({ label: "Hospital appointments" });
  await expect(page.getByLabel("Sample requirement")).toHaveValue(
    /doctor search/,
  );
  await page
    .getByLabel("Sample requirement")
    .fill("Home page. No online ordering.");
  await page.getByRole("button", { name: "Analyse locally" }).click();
  const panel = page.locator("#requirements");
  await panel.locator("summary").filter({ hasText: "Online ordering" }).click();
  await expect(panel.getByText("“No online ordering.”")).toBeVisible();
  await panel.getByRole("button", { name: "Original message" }).click();
  await expect(panel.locator("blockquote")).toContainText(
    "Home page. No online ordering.",
  );
  await page
    .getByRole("slider", { name: /Additional development hours/ })
    .fill("24");
  for (const selector of ["#approval", "figure"]) {
    await expect(page.locator(selector)).toContainText("₹50,600");
    await expect(page.locator(selector)).toContainText("6 working days");
  }
});
