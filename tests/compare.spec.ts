import { test, expect } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";

test("Nevada order reverses by median and both calendars follow one keyboard selection", async ({
  page,
}) => {
  await page.goto("/compare");
  const summary = page.getByRole("heading", { level: 2 });
  await expect(summary).toContainText("Washoe County");
  await page.getByRole("button", { name: /^Median day/ }).click();
  await expect(summary).toContainText("Clark County");
  await expect(page).toHaveURL(/metric=median/);
  const first = page.getByRole("group", { name: /Daily PM₂.₅ in Washoe/ });
  const second = page.getByRole("group", { name: /Daily PM₂.₅ in Clark/ });
  await expect(
    first.getByRole("button", { pressed: true }),
  ).toHaveAccessibleName(/Sep 13, 119.80/);
  await expect(first.getByRole("button", { name: /peak day/ })).toHaveCount(10);
  await first.getByRole("button", { pressed: true }).press("ArrowRight");
  await expect(page).toHaveURL(/day=2020-09-14/);
  await expect(
    second.getByRole("button", { pressed: true }),
  ).toHaveAccessibleName(/^Sep 14/);
  const date = page.getByLabel("Inspect the same date in both counties");
  await date.fill("2020-02-29");
  await expect(page).toHaveURL(/day=2020-02-29/);
  await page.reload();
  await expect(
    first.getByRole("button", { pressed: true }),
  ).toHaveAccessibleName(/^Feb 29/);
  await expect(
    second.getByRole("button", { pressed: true }),
  ).toHaveAccessibleName(/^Feb 29/);
  await expect(summary).toContainText("Clark County");
  await page.getByRole("button", { name: "Table", exact: true }).click();
  const table = page.getByRole("region", { name: /Daily concentrations in/ });
  await expect(table.locator("tbody tr")).toHaveCount(366);
  await expect(table.getByRole("button", { pressed: true })).toHaveText(
    "Feb 29",
  );
  await page.getByLabel("Year", { exact: true }).click();
  await page.getByRole("option", { name: "2021", exact: true }).click();
  await expect(date).toHaveValue("2021-02-28");
  await expect(summary).toContainText("Washoe County");
});

test("matching uses the current cohort, weighting and mean tolerance", async ({
  page,
}) => {
  await page.goto("/compare?year=2021");
  const peers = page.getByRole("region", {
    name: "Counties with a similar mean",
  });
  await expect(peers).toContainText("3 matches");
  await peers.getByRole("combobox").click();
  await page.getByRole("option", { name: "±0.05 µg/m³", exact: true }).click();
  await expect(page).toHaveURL(/tolerance=0.05/);
  await expect(peers.locator("tbody tr")).toHaveCount(1);
  await peers.getByRole("button", { name: /Compare with Madera/ }).click();
  await expect(page).toHaveURL(/b=06039/);
  await expect(page.getByRole("heading", { level: 2 })).toContainText(
    "Madera County",
  );
  await page.getByLabel("Daily estimate", { exact: true }).click();
  await page
    .getByRole("option", { name: "Population weighted", exact: true })
    .click();
  await expect(page).toHaveURL(/weight=population/);
  await expect(
    peers.getByRole("button", { name: /Compare with Madera/ }),
  ).toHaveCount(0);
  await page.getByLabel("Peak days", { exact: true }).click();
  await page.getByRole("option", { name: "Top 5", exact: true }).click();
  const calendar = page.getByRole("group", { name: /Daily PM₂.₅ in Washoe/ });
  await expect(calendar.getByRole("button", { name: /peak day/ })).toHaveCount(
    5,
  );
});

test("ineligible series never generate a comparison or archive", async ({
  page,
}) => {
  await page.goto("/compare?a=12129&weight=population&cohort=fixed");
  await expect(
    page.getByRole("heading", { name: "Outside this cohort" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Download ZIP" })).toHaveCount(
    0,
  );
});

test("downloaded archive reproduces the daily figure and all peer decisions offline", async ({
  page,
}, info) => {
  await page.goto(
    "/compare?weight=population&day=2020-02-29&peak=20&metric=peak&reduction=15",
  );
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download ZIP" }).click();
  const file = await download;
  const files = unzipSync(await readFile(await file.path()));
  const dir = info.outputPath("archive");
  await mkdir(dir, { recursive: true });
  for (const [name, data] of Object.entries(files)) {
    expect(path.basename(name)).toBe(name);
    await writeFile(path.join(dir, name), data);
  }
  const spec = JSON.parse(strFromU8(files["study.json"]));
  expect(spec).toMatchObject({
    year: 2020,
    peak: 20,
    weight: "population",
    day: "2020-02-29",
    metric: "peak",
  });
  expect(new URL(spec.url).searchParams.get("version")).toBe(spec.version);
  expect(strFromU8(files["daily.csv"]).trim().split("\n")).toHaveLength(733);
  expect(strFromU8(files["peers.csv"]).trim().split("\n")).toHaveLength(3055);
  const output = execFileSync("python3", ["reproduce.py"], {
    cwd: dir,
    encoding: "utf8",
    timeout: 15000,
  });
  expect(output).toContain("All checks passed");
  expect(
    (await readFile(path.join(dir, "rebuilt.svg"))).equals(files["figure.svg"]),
  ).toBe(true);
});
