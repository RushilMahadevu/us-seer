import { chromium } from "playwright";
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
  });
  try {
    for (let run = 1; run <= 5; run++) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 3 });
      let bytes = 0;
      cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
      await page.goto(
        (process.env.BASE_URL || "http://127.0.0.1:4145") + "/map",
        { waitUntil: "domcontentloaded" },
      );
      await page.waitForFunction(
        () =>
          document.querySelectorAll(".rsm-geography,[data-fips]").length > 3000,
      );
      const ready = await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => r(Math.round(performance.now()))),
            ),
          ),
      );
      const transfer = bytes;
      if (run === 1 && process.env.SHOT)
        await page.screenshot({ path: process.env.SHOT });
      const interaction = await page.evaluate(
        () =>
          new Promise((r) => {
            const start = performance.now();
            document
              .querySelector("[data-fips], .rsm-geography")
              .dispatchEvent(new MouseEvent("click", { bubbles: true }));
            requestAnimationFrame(() =>
              requestAnimationFrame(() =>
                r(Math.round(performance.now() - start)),
              ),
            );
          }),
      );
      console.log(JSON.stringify({ run, ready, transfer, interaction }));
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
