import { test, expect } from "@playwright/test";

test("only the bottom footer remains and matches both themes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [path, width] of [
    ["/", 320],
    ["/sources", 1280],
  ] as const) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto(path);
    if (path === "/sources")
      await page.getByRole("button", { name: "Toggle color theme" }).click();
    await expect(
      page.getByRole("navigation", { name: "Quick links" }),
    ).toHaveCount(0);
    await expect(page.locator('a[href="/walkthrough.mp4"]')).toHaveCount(0);
    const bar = page.locator("footer");
    await expect(bar).not.toBeInViewport();
    await bar.scrollIntoViewIfNeeded();
    await expect(bar).toHaveCSS(
      "background-color",
      await page
        .locator("body")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
    );
    await bar.getByRole("button", { name: "Back to top" }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  }
});

test("placeholder clears when study data arrives", async ({ page }) => {
  for (const view of ["map", "compare", "lab", "sources"]) {
    let release!: () => void;
    const waiting = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/study/names.json", async (route) => {
      await waiting;
      await route.continue();
    });
    await page.goto("/" + view, { waitUntil: "domcontentloaded" });
    const skeleton = page.locator('main > [data-placeholder="' + view + '"]');
    await expect(skeleton).toBeVisible();
    release();
    await expect(skeleton).toHaveCount(0);
    await page.unroute("**/study/names.json");
  }
});
