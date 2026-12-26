import { expect, test } from "@playwright/test";

test("landing page offers direct map access and a county story", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Explore the map" }).click();
  await expect(page).toHaveURL(/\/map$/);
  await page.getByRole("link", { name: "US-SEER home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Scroll to explore" }).click();
  await expect(page.locator("#madera")).toBeInViewport({ ratio: 0.95 });
  await expect(
    page.getByRole("link", { name: "Open map", exact: true }),
  ).toBeInViewport();
  await page
    .getByRole("link", { name: "Open Madera County, CA on the map" })
    .click();
  await expect(page.getByRole("complementary")).toContainText("Madera County");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByText("Scroll to explore").click();
  await page.getByText("See the daily readings").click();
  await expect(page.locator("#peaks figure")).toBeInViewport();
  await page
    .getByRole("link", { name: "Compare counties", exact: true })
    .click();
  await expect(page).toHaveURL(/compare\?a=06039&b=06019/);
  await expect(page.locator("main")).toContainText("Fresno");
});

test("county markers stay centered while hovered", async ({ page }) => {
  await page.goto("/");
  for (const pin of await page.locator('a[href^="/map?a="]:visible').all()) {
    const before = await pin.boundingBox();
    await pin.hover();
    await expect(pin.locator("span")).toHaveCSS("opacity", "1");
    expect(await pin.boundingBox()).toEqual(before);
  }
});

test("small screens keep maps and chart below the copy", async ({ page }) => {
  await page.goto("/");
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    for (const section of await page.locator("main section").all()) {
      const copy = await section
        .locator(":scope > div:first-child")
        .boundingBox();
      const frame = section.locator(":scope > div:has(img), figure");
      if (await frame.locator("img").count()) {
        await expect(frame).toHaveCSS("overflow", "clip");
      }
      const visual = await frame.boundingBox();
      expect(visual!.y).toBeGreaterThanOrEqual(copy!.y + copy!.height);
    }
  }
});
