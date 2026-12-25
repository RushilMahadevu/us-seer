import { test, expect } from "@playwright/test";
import { site } from "../app/metadata";

test("shared links have static page-specific previews without client scripts", async ({
  browser,
  request,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  for (const route of ["map", "compare", "lab", "sources", "analysis"]) {
    const name = route === "analysis" ? "lab" : route;
    await page.goto("/" + route);
    const url = site + "/" + name;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      url,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      url,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    const image = "/social/" + name + ".png";
    for (const selector of [
      'meta[property="og:image"]',
      'meta[name="twitter:image"]',
    ]) {
      await expect(page.locator(selector)).toHaveAttribute(
        "content",
        site + image,
      );
    }
    const response = await request.get(image);
    expect(response.headers()["content-type"]).toContain("image/png");
    const png = await response.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  }
  await page.close();
});

test("favicon, touch and installed app icons resolve", async ({
  page,
  request,
}) => {
  await page.goto("/map");
  const links = await page
    .locator('link[rel="icon"],link[rel="apple-touch-icon"]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")!));
  expect(links.map((link) => link.split("?")[0]).sort()).toEqual([
    "/apple-touch-icon.png",
    "/favicon-96x96.png",
    "/favicon.ico",
    "/favicon.svg",
  ]);
  for (const link of links)
    expect((await request.get(link)).headers()["content-type"]).toMatch(
      /^image\//,
    );
  const path = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(path!)).json();
  expect(manifest.start_url).toBe("/map");
  for (const icon of manifest.icons) {
    const png = await (await request.get(icon.src)).body();
    expect(png.readUInt32BE(16) + "x" + png.readUInt32BE(20)).toBe(icon.sizes);
  }
});
