import { expect, test } from "@playwright/test";

test("map preferences and study controls survive navigation", async ({
  page,
}) => {
  await page.goto("/map");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await page.getByRole("button", { name: "Hide county panel" }).click();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Show county panel" }).click();
  const resize = page.getByRole("separator", { name: "County panel width" });
  await resize.press("ArrowLeft");
  await expect(resize).toHaveAttribute("aria-valuenow", "440");
  await page.getByRole("button", { name: "Timeline" }).click();
  await page.getByRole("button", { name: "2019" }).click();
  await expect(page).toHaveURL(/year=2019/);
  await page.getByLabel("Daily estimate", { exact: true }).click();
  await page
    .getByRole("option", { name: "Population weighted", exact: true })
    .click();
  await expect(page).toHaveURL(/weight=population/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Health & census" }).click();
  await expect(page.getByRole("complementary")).toContainText("95% CI");
  await page.getByRole("button", { name: "Map settings" }).click();
  await page.getByRole("checkbox", { name: "Legend" }).uncheck();
  await expect(page.locator(".mapcard .legend")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Table", exact: true }).click();
  await page.getByLabel("Filter county table").fill("32003");
  await page.getByRole("button", { name: /Clark County/ }).click();
  await expect(page.getByRole("complementary")).toContainText("Clark County");
  await expect(page.locator(".map-svg")).toBeVisible();
});

test("mobile panel, tour, source tabs and reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/map");
  const open = page.getByRole("button", { name: /Washoe County/ });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Selected county" });
  await expect(dialog).toContainText("9.89");
  await dialog.getByRole("button", { name: "Calculation settings" }).click();
  await dialog.getByLabel("County set").click();
  await page
    .getByRole("option", { name: "Selected year", exact: true })
    .click();
  await expect(page).toHaveURL(/cohort=annual/);
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.getByRole("button", { name: "Navigation" }).click();
  await page.getByRole("button", { name: "Tour", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Compare two counties");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Navigation" }).click();
  await page.getByRole("link", { name: "Sources", exact: true }).click();
  await page.getByRole("searchbox").fill("WONDER");
  await expect(page.locator(".source-grid a")).toHaveCount(1);
  await page.getByRole("button", { name: "Downloads", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Analysis bundle" }),
  ).toBeVisible();
});

test("layer selection keeps the map in place and preserves the original county fill", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/map");
  const geometry = page.locator('[data-fips="32031"]');
  await expect(geometry).toHaveAttribute("fill", /^#/);
  const before = await geometry.boundingBox();
  const trigger = page.getByRole("combobox", { name: "Map layer" });
  await trigger.press("Enter");
  await expect(
    page.getByRole("option", { name: "Annual mean", exact: true }),
  ).toBeVisible();
  expect(await geometry.boundingBox()).toEqual(before);
  await page.keyboard.press("ArrowDown");
  // Radix schedules keyboard focus on the next task. Confirm the target before Enter.
  await expect(
    page.getByRole("option", { name: "Median day", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/metric=median/);
  const outline = page.locator('[data-selected-fips="32031"]');
  await expect(outline).toHaveAttribute("fill", "none");
  await expect(outline.locator("circle")).toHaveCount(0);
  await expect(page.getByRole("complementary")).toContainText("#2,466");
  const trace = page.getByRole("slider", { name: "Inspect daily PM₂.₅" });
  await trace.press("Home");
  await expect(trace).toHaveAttribute("aria-valuetext", /^Jan 1,/);
  await trace.press("End");
  await expect(trace).toHaveAttribute("aria-valuetext", /^Dec 31,/);
  expect(errors).toEqual([]);
});
