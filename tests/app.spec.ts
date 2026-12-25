import { test, expect } from "@playwright/test";
test("county selection transfers from atlas through compare and reload", async ({
  page,
}) => {
  await page.goto("/map");
  await expect(page.getByRole("complementary")).toContainText("9.89");
  await page.locator('[data-fips="32003"]').dispatchEvent("click");
  await expect(page.getByRole("complementary")).toContainText("Clark County");
  await page.getByLabel("Map layer", { exact: true }).click();
  await page.getByRole("option", { name: "Median day", exact: true }).click();
  await expect(page.getByRole("complementary")).toContainText("#1,439");
  await page.getByRole("link", { name: "Compare daily profiles" }).click();
  await expect(page).toHaveURL(/a=32003&b=32031/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 2 })).toContainText(
    "Clark County",
  );
});
test("deferred city search, keyboard focus, and contextual geography", async ({
  page,
}) => {
  await page.goto("/map?a=06039");
  const search = page.getByRole("combobox", {
    name: "Find a county, city or FIPS",
  });
  await search.fill("Reno, NV");
  await expect(page.getByRole("option", { name: /Reno, NV/ })).toBeVisible();
  await search.press("Enter");
  await expect(page.getByRole("complementary")).toContainText("Washoe County");
  await page.getByLabel("Map layer", { exact: true }).click();
  await page.getByRole("option", { name: "Uninsured", exact: true }).click();
  await expect(page.getByRole("complementary")).toContainText("10%");
  await search.fill("09110");
  await page.getByRole("option", { name: /09110/ }).click();
  await expect(page.getByRole("complementary")).toContainText(
    "matching polygon",
  );
  await page.reload();
  await expect(page.getByRole("complementary")).toContainText("09110");
  await page.getByRole("button", { name: "Return to PM₂.₅" }).click();
  await expect(page.getByRole("complementary")).toContainText("Washoe County");
});
test("national sensitivity controls and monitor dates persist", async ({
  page,
}) => {
  await page.goto("/lab?monitor=32003&monitorDay=2020-02-29");
  await expect(page.locator(".stat")).toHaveText("38.56%");
  const slider = page.getByRole("slider");
  await expect(slider).toHaveAttribute("aria-valuetext", /Feb 29/);
  await slider.press("ArrowRight");
  await expect(page).toHaveURL(/monitorDay=2020-03-01/);
  await page.getByLabel("Top group", { exact: true }).click();
  await page.getByRole("option", { name: "Top 5%", exact: true }).click();
  await expect(page.locator(".stat")).toHaveText("60.78%");
  await page.getByLabel("Year", { exact: true }).click();
  await page.getByRole("option", { name: "2019", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Clark", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#monitors")).toContainText("363");
  await expect(page).not.toHaveURL(/monitorDay=/);
});
test("unavailable versions fail visibly, old projections and collateral are gone", async ({
  page,
  request,
}) => {
  await page.goto("/compare?version=pm25-v0");
  await expect(page.locator("main[role=alert]")).toContainText("unavailable");
  for (const path of [
    "/data/causal_estimates.json",
    "/data/spatial_econometrics_results.json",
    "/US-SEER.mp4",
    "/earth-prize/US-SEER_Policy_Simulator_and_Briefings.pdf",
  ]) {
    expect((await request.get(path)).status()).toBe(404);
  }
});
test("data catalog download targets and narrow views", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  for (const view of ["map", "compare", "lab", "sources"]) {
    await page.goto("/" + view);
    await page
      .locator("main")
      .getByRole("heading", { level: 2 })
      .first()
      .waitFor();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
  const urls = await page
    .locator(".downloads a")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
  expect(urls.length).toBeGreaterThan(10);
  for (const url of urls)
    expect((await request.head(url)).status(), url).toBe(200);
});
