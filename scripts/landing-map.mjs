// Run with npx tsx scripts/landing-map.mjs when the study data changes.
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { geometry } from "../app/study/geography.ts";

const read = (file) => JSON.parse(readFileSync("public/" + file, "utf8"));
const data = read("study/summary/2020-county.json");
const { counties } = geometry(read("data/counties-10m.json"));
const width = 2880,
  height = 1800;
const svg = (body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 960 600">${body}</svg>`,
  );
const regions = counties.filter(
  (c) => data[c.id]?.full && !["02", "15", "72"].includes(c.id.slice(0, 2)),
);
const pixels = await sharp(
  svg(
    regions
      .map((c) => {
        const v = Math.min(255, Math.round(data[c.id].mean * 12));
        return `<path fill="rgb(${v},0,0)" d="${c.d}"/>`;
      })
      .join(""),
  ),
)
  .ensureAlpha()
  .raw()
  .toBuffer();
let seed = 32;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const palette = [
  "#72543a",
  "#946937",
  "#b78346",
  "#d5974b",
  "#efab53",
  "#ffc66a",
  "#ffdf94",
  "#fff0ba",
  "#fffadc",
];
let dots = "";
for (let y = 0; y < 600; y += 5) {
  for (let x = y % 10 ? 2 : 0; x < 960; x += 5) {
    const i = (y * 3 * width + x * 3) * 4;
    const inside = pixels[i + 3] > 100;
    if (!inside && random() > 0.032) continue;
    const value = pixels[i] / 12;
    const color = palette[Math.max(0, Math.min(8, Math.floor(value - 3)))];
    const r = inside ? 1.4 + random() * 0.6 : 0.25 + random() * 0.6;
    dots += `<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}" fill="${inside ? color : "#dda861"}" fill-opacity="${(inside ? 0.72 + random() * 0.28 : random() * 0.48).toFixed(2)}"/>`;
  }
}
const layer = svg(dots);
const glow = await sharp(layer).blur(24).png().toBuffer();
await sharp(glow)
  .composite([{ input: layer }])
  .webp({ quality: 85, alphaQuality: 80 })
  .toFile("public/atlas.webp");
