// Build a small silhouette using the atlas projection, without fetching the county file at runtime.
import { readFileSync } from "node:fs";
import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import sharp from "sharp";
const topology = JSON.parse(
  readFileSync("public/data/counties-10m.json", "utf8"),
);
const path = geoPath(geoAlbersUsa().translate([480, 292]).scale(1240));
const outline = path(feature(topology, topology.objects.nation));
await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="298" viewBox="0 0 960 596"><path d="${outline}"/></svg>`,
  ),
)
  .webp()
  .toFile("public/map-placeholder.webp");
