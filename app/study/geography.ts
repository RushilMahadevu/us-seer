import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";

// Fixed bins preserve comparability across years. Colors encode values, not risk categories.
export const ramps = [
  "#10b981",
  "#34d399",
  "#a3e635",
  "#facc15",
  "#fb923c",
  "#f87171",
  "#ef4444",
  "#dc2626",
  "#991b1b",
];

export const limits = {
  mean: [4, 5, 6, 7, 8, 9, 10, 12],
  median: [3, 4, 5, 6, 7, 8, 9, 10],
  peak: [3, 4, 5, 6, 8, 10, 15, 20],
  shift: [-500, -200, -50, 51, 201, 501],
};
export type Shape = Topology<{
  counties: GeometryCollection;
  states: GeometryCollection;
}>;
export function geometry(topology: Shape) {
  const projection = geoAlbersUsa().translate([480, 292]).scale(1240);
  const path = geoPath(projection);
  const counties = feature(
    topology,
    topology.objects.counties,
  ).features.flatMap((f) => {
    const d = path(f);
    if (!d) return [];
    const [[x0, y0], [x1, y1]] = path.bounds(f);
    return [
      {
        id: String(f.id).padStart(5, "0"),
        d,
        x: (x0 + x1) / 2,
        y: (y0 + y1) / 2,
        size: Math.max(x1 - x0, y1 - y0),
      },
    ];
  });
  return {
    counties,
    borders: path(mesh(topology, topology.objects.states)) ?? "",
  };
}
