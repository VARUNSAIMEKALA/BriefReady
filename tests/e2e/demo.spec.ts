import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";

for (const width of [390, 1280]) {
  test(
    "signed-out Juniper demo at " + width + "px",
    async ({ page, context }) => {
      await page.setViewportSize({ width, height: 850 });
      const calls: string[] = [];
      page.on("request", (req) => {
        if (new URL(req.url()).pathname.startsWith("/api/"))
          calls.push(req.url());
      });
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      async function checkLayout() {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        expect(
          violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        ).toEqual([]);
      }
      await page.goto("/demo");
      await expect(
        page.getByRole("heading", { name: "Juniper Café Website" }),
      ).toBeVisible();
      await checkLayout();
      await page
        .getByRole("button", { name: /Online ordering Excluded/ })
        .click();
      await expect(page.locator("mark")).toHaveText("No online ordering.");
      await button("Review follow-up").click();
      await expect(button("View project brief")).toBeDisabled();
      await checkLayout();
      await page
        .getByRole("button", { name: /Keep ordering for later/ })
        .click();
      await button("View project brief").click();
      await expect(page.getByText("₹24,200", { exact: true })).toBeVisible();
      await expect(page.getByText(/outside the launch scope/)).toBeVisible();
      await button("Change scope").click();
      await page
        .getByRole("button", { name: /Include ordering at launch/ })
        .click();
      await button("View project brief").click();
      await checkLayout();
      await expect(page.getByText("₹50,600", { exact: true })).toBeVisible();
      const saved = page.waitForEvent("download");
      await button("Download brief").click();
      const file = await saved;
      expect(await readFile(await file.path(), "utf8")).toContain(
        "Add online ordering at launch",
      );
      await button("Reset Demo").click();
      await expect(page.locator("mark")).toHaveText("three-page website");
      await button("Review follow-up").click();
      await expect(button("View project brief")).toBeDisabled();
      expect(calls).toEqual([]);
      expect(
        (await context.cookies()).filter((c) => c.name.startsWith("br-")),
      ).toEqual([]);
      await page.goto("/");
      await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
      await page.getByRole("link", { name: "Try Demo" }).click();
      await expect(page).toHaveURL(/\/demo$/);
      await expect(button("Review follow-up")).toBeVisible();
    },
  );
}
