// Render a one-minute tour from real release views. Requires local ffmpeg and Chromium.
import { chromium } from "playwright";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
const tmp = mkdtempSync(join(tmpdir(), "usseer-tour-"));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  const base = process.env.BASE_URL ?? "http://127.0.0.1:4145";
  let i = 0;
  const captions = [];
  async function frame(caption, scroll) {
    await page.evaluate(() => document.fonts.ready);
    if (scroll)
      await scroll.evaluate((node) =>
        window.scrollTo(0, node.getBoundingClientRect().top + scrollY - 30),
      );
    else await page.evaluate(() => scrollTo(0, 0));
    await page.mouse.move(0, 0);
    await page.evaluate(
      ({ caption, i }) => {
        document.querySelector("#tourCaption")?.remove();
        const bottom = document.createElement("div");
        bottom.id = "tourCaption";
        bottom.style.cssText =
          "position:fixed;z-index:99;bottom:0;left:0;right:0;background:#1e1e1c;border-top:1px solid #50493e;color:white;padding:24px 54px;display:flex;align-items:center;gap:38px;font-size:23px;font-weight:500;min-height:90px;box-shadow:0 -3px 15px #06272715";
        const index = document.createElement("span");
        index.textContent = "US-SEER   /   " + String(i + 1).padStart(2, "0");
        index.style.cssText =
          "font:500 18px var(--mono);white-space:pre;color:#d6bd8a";
        bottom.append(index, document.createTextNode(caption));
        document.body.append(bottom);
      },
      { caption, i },
    );
    await page.waitForTimeout(350);
    await page.screenshot({
      path: join(tmp, "tour" + i + ".png"),
      animations: "disabled",
    });
    const time = (t) =>
      "00:" +
      String(Math.floor(t / 60)).padStart(2, "0") +
      ":" +
      String(t % 60).padStart(2, "0") +
      ".000";
    captions.push(time(i * 6) + " --> " + time((i + 1) * 6) + "\n" + caption);
    i++;
  }
  await page.goto(base + "/map");
  await page.locator('[data-fips="32031"]').waitFor();
  await page.getByText("366 days", { exact: true }).waitFor();
  await frame(
    "Which county has higher modeled PM₂.₅? The answer can depend on how we summarize the year.",
  );
  await page.getByRole("link", { name: "Compare daily profiles" }).click();
  await page.locator("#summary-title").waitFor();
  await frame(
    "In 2020, Washoe had the higher annual mean. Every day contributes to that average.",
  );
  await page.getByRole("button", { name: /^Median day/ }).click();
  await page.waitForURL(/metric=median/);
  await frame(
    "Switch to the median day and Clark ranks higher. Both counties have all 366 days.",
  );
  await frame(
    "The ten highest days account for 23.48% of Washoe’s annual sum, compared with 8.81% in Clark.",
    page.locator("#profiles-title"),
  );
  await page.getByLabel("Daily estimate", { exact: true }).click();
  await page
    .getByRole("option", { name: "Population weighted", exact: true })
    .click();
  await page.getByText(/Five counties lack/).waitFor();
  await frame(
    "The reversal holds with population weighting. Five counties drop out because data are missing.",
  );
  await page.getByLabel("Year", { exact: true }).click();
  await page.getByRole("option", { name: "2021", exact: true }).click();
  await page.getByLabel("Daily estimate", { exact: true }).click();
  await page.getByRole("option", { name: "County mean", exact: true }).click();
  await page.getByRole("heading", { name: /Washoe County.*median/ }).waitFor();
  await frame(
    "In 2021, the reversal disappears. This time Washoe also has the higher median.",
  );
  await page.goto(base + "/lab");
  await page.locator(".stat").waitFor();
  await frame(
    "Across five years, 26.34% of the top tenth by mean left that group by median, on average.",
  );
  await frame(
    "Explore all twelve combinations of cutoffs, coverage rules and daily estimates.",
    page.locator(".sensitivity").locator("..").locator(".."),
  );
  await page.getByRole("slider").waitFor();
  await frame(
    "In Washoe, monitors and the model share nine peak dates. They may also share inputs.",
    page.locator("#monitors"),
  );
  await page.goto(base + "/compare");
  const zip = page.getByRole("button", { name: "Download ZIP" });
  await zip.waitFor();
  await frame(
    "Download the data and Python script to rebuild this figure, or copy a link to the same comparison.",
    zip.locator("..").locator("..").locator("#profiles-title"),
  );
  if (i !== 10) throw Error("Unexpected frame count");
  writeFileSync(
    "public/walkthrough.vtt",
    "WEBVTT\n\n" + captions.join("\n\n") + "\n",
  );
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    "1/6",
    "-i",
    join(tmp, "tour%d.png"),
    "-t",
    "60",
    "-r",
    "24",
    "-c:v",
    "libx264",
    "-preset",
    "fast",
    "-crf",
    "16",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "public/walkthrough.mp4",
  ]);
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
