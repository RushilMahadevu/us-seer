// Render the site mark and share cards from the same vector artwork, fonts,
// projection and fixed county cohort used in the interactive atlas.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HeartbeatIcon } from "@phosphor-icons/react/dist/ssr/Heartbeat";
import { chromium } from "@playwright/test";
import { geometry, limits, ramps } from "../app/study/geography.ts";

const charcoal = "#151514",
  gold = "#d6bd8a";
function mark(padding, radius, weight = "duotone") {
  const heart = renderToStaticMarkup(
    createElement(HeartbeatIcon, {
      size: 256 - 2 * padding,
      color: gold,
      weight,
      x: padding,
      y: padding,
    }),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <rect width="256" height="256" rx="${radius}" fill="${charcoal}"/>${heart}
  </svg>`;
}

// Store PNG frames directly in an ICO directory.
function ico(frames) {
  const directory = Buffer.alloc(6 + 16 * frames.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(frames.length, 4);
  let offset = directory.length;
  frames.forEach((frame, index) => {
    const i = 6 + 16 * index;
    directory[i] = directory[i + 1] = frame.readUInt32BE(16);
    directory.writeUInt16LE(1, i + 4);
    directory.writeUInt16LE(32, i + 6);
    directory.writeUInt32LE(frame.length, i + 8);
    directory.writeUInt32LE(offset, i + 12);
    offset += frame.length;
  });
  return Buffer.concat([directory, ...frames]);
}

const data = (path) => JSON.parse(readFileSync("public/" + path, "utf8"));
const geo = geometry(data("data/counties-10m.json"));
const rows = data("study/summary/2020-county.json");
const counties = geo.counties
  .map(({ id, d }) => {
    const value = rows[id]?.mean;
    const fill =
      value == null
        ? "#454440"
        : ramps[limits.mean.filter((c) => c <= value).length];
    return `<path d="${d}" fill="${fill}"/>`;
  })
  .join("");
const font = (path) =>
  readFileSync(
    "node_modules/geist/dist/fonts/" + path + "-Variable.woff2",
    "base64",
  );
const styles = `
@font-face{font-family:Geist;src:url(data:font/woff2;base64,${font("geist-sans/Geist")});font-weight:100 900}
@font-face{font-family:Mono;src:url(data:font/woff2;base64,${font("geist-mono/GeistMono")});font-weight:100 900}
body{margin:0;background:${charcoal};color:#f7f6f2;font:500 21px Mono}
header,footer{position:absolute;left:60px;right:60px;display:flex;align-items:center;justify-content:space-between}
header{top:45px;color:${gold};letter-spacing:1px}
strong{display:flex;align-items:center;gap:16px;font-size:36px;letter-spacing:-1.8px;color:#f7f6f2}
strong svg{width:56px;outline:1.5px solid #776746;border-radius:100%}
main{position:absolute;left:60px;top:140px;height:344px;display:flex;flex-direction:column;justify-content:center}
h1{margin:0;font:610 76px/.99 Geist;letter-spacing:-3.9px}
p{margin:28px 0 0;color:${gold};font-size:24px;letter-spacing:-.8px}
.map{position:absolute;top:106px;right:28px;width:662px}
footer{bottom:42px;border-top:1px solid #45433c;padding-top:23px;color:#cfcdc4;letter-spacing:-.55px}
sub{font-size:.68em;line-height:0;letter-spacing:-.1em} aside{display:flex;align-items:center;gap:15px}
i{display:flex;gap:2px}
b{width:27px;height:13px}
`;
const titles = {
  map: "Air quality<br>by county",
  compare: "Compare<br>counties",
  lab: "Exposure<br>rankings",
  sources: "Data sources<br>and methods",
};
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
});
try {
  const page = await browser.newPage();
  async function icon(size, artwork) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>body{margin:0}</style>${artwork}`);
    return page.screenshot({ omitBackground: true });
  }
  const favicon = mark(8, 62, "bold");
  writeFileSync("public/favicon.svg", favicon + "\n");
  const frames = [];
  for (const size of [16, 32, 48]) frames.push(await icon(size, favicon));
  writeFileSync("public/favicon.ico", ico(frames));
  for (const [file, size, art] of [
    ["favicon-96x96", 96, favicon],
    ["apple-touch-icon", 180, mark(24, 0)],
    ["icon-192", 192, mark(24, 60)],
    ["icon-512", 512, mark(24, 60)],
    ["icon-maskable", 512, mark(38, 0)],
  ])
    writeFileSync("public/" + file + ".png", await icon(size, art));

  mkdirSync("public/social", { recursive: true });
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<!doctype html><meta charset=utf-8><style>${styles}</style>
    <header><strong>${mark(15, 128)}US-SEER</strong>2018–2022</header>
    <main><h1></h1><p>Modeled daily PM<sub>2.5</sub></p></main>
    <svg class="map" viewBox="0 0 960 596">
      <g stroke="#ffffff52" stroke-width=".5">${counties}</g>
      <path d="${geo.borders}" stroke="#ffffffcc" stroke-width="1.6" fill="none"/>
    </svg>
    <footer><span>2020 annual mean PM<sub>2.5</sub> (µg/m³)</span>
      <aside>&lt;${limits.mean[0]} <i>${ramps.map((c) => `<b style="background:${c}"></b>`).join("")}</i> ≥${limits.mean.at(-1)}</aside><aside><b style="background:#454440"></b>No data</aside>
    </footer>`);
  for (const [pageName, title] of Object.entries(titles)) {
    await page.locator("h1").evaluate((el, text) => {
      el.innerHTML = text;
    }, title);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "public/social/" + pageName + ".png" });
  }
} finally {
  await browser.close();
}
