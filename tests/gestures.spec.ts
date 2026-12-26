import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

test("two fingers zoom the map in and out without selecting a county", async ({
  page,
}) => {
  await page.goto("/map");
  const svg = page.locator(".map-svg");
  await expect(svg).toBeVisible();
  const box = (await svg.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  const session = await page.context().newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
    ...offsets: number[]
  ) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: offsets.map((dx, id) => ({ x: x + dx, y, id })),
    });
  const group = svg.locator(":scope > g");
  const scale = () =>
    group.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  await touch("touchStart", -30, 30);
  await touch("touchMove", -60, 60);
  await expect(group).toHaveCSS("transition-duration", "0s");
  await expect.poll(scale).toBeCloseTo(2, 1);
  await touch("touchMove", -90, 90);
  await expect.poll(scale).toBeCloseTo(3, 1);
  await touch("touchEnd");
  await touch("touchStart", -90, 90);
  await touch("touchMove", -45, 45);
  await expect.poll(scale).toBeCloseTo(1.5, 1);
  await touch("touchMove", -15, 15);
  await expect.poll(scale).toBe(1);
  await touch("touchEnd");
  await expect(page.locator(".sheet-button")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);
  await touch("touchStart", -30, 30);
  await touch("touchCancel");
  await expect(svg).not.toHaveAttribute("data-gesturing", "");
  await page.touchscreen.tap(x, y);
  await expect(page.locator(".sheet-button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});
