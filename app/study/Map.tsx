import { useMemo, useState, useRef, memo } from "react";
import Link from "next/link";
import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import {
  Plus,
  Minus,
  Focus,
  RotateCcw,
  ArrowRight,
  MapPin,
  List,
  Map as MapIcon,
} from "lucide-react";
import {
  type StudyProps,
  type Layer,
  type Context,
  type ContextRow,
  formatted,
  fmt,
  rankLabel,
  metricValue,
  metrics,
  pathFor,
  signed,
} from "./core";
import { useData } from "./data";

const ramps = [
  "#dbefec",
  "#a4d9ce",
  "#6cbcb1",
  "#34998e",
  "#13766f",
  "#0b5355",
  "#063940",
];
const divergent = [
  "#a84019",
  "#d87943",
  "#f2b98b",
  "#dce7e4",
  "#89c9bc",
  "#258980",
  "#074f50",
];
const layers: Record<Layer, [string, string, number[]]> = {
  mortalityRate: [
    "2018–22 · Crude J40–J47 mortality per 100,000",
    "",
    [35, 45, 55, 65, 80, 100],
  ],
  asthmaPrev: [
    "2022 · Modeled crude adult asthma",
    "%",
    [8, 9, 10, 11, 12, 13],
  ],
  copdPrev: ["2022 · Modeled crude adult COPD", "%", [5, 6, 7, 8, 10, 12]],
  smokingPrev: [
    "2022 · Modeled crude adult smoking",
    "%",
    [12, 14, 16, 18, 21, 24],
  ],
  pctPoverty: ["2018–22 · Below poverty level", "%", [8, 10, 12, 15, 19, 24]],
  pctUninsured: [
    "2018–22 · Uninsured civilian noninstitutionalized population",
    "%",
    [4, 6, 8, 10, 13, 16],
  ],
  pctNoHS: ["2018–22 · No diploma, age 25+", "%", [6, 8, 10, 13, 16, 20]],
  mdRate: [
    "2022 · State physician rate per 100,000",
    "",
    [210, 245, 270, 300, 340, 380],
  ],
  rucc: ["2023 · USDA rural–urban continuum code", "", [2, 3, 4, 5, 7, 9]],
};
const limits = {
  mean: [5, 6, 7, 8, 9, 10],
  median: [4, 5, 6, 7, 8, 9],
  peak: [4, 6, 8, 10, 15, 20],
  shift: [-500, -200, -50, 51, 201, 501],
};
type Shape = Topology<{
  counties: GeometryCollection;
  states: GeometryCollection;
}>;
function geometry(topology: Shape) {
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
const Shapes = memo(function Shapes({
  geo,
  colors,
}: {
  geo: ReturnType<typeof geometry>;
  colors: Record<string, string>;
}) {
  return (
    <>
      {geo.counties.map(({ d, id }) => (
        <path
          data-fips={id}
          key={id}
          d={d}
          fill={colors[id] ?? "var(--empty)"}
          stroke="var(--boundary)"
          strokeWidth=".32"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path
        d={geo.borders}
        fill="none"
        stroke="var(--boundary)"
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
    </>
  );
});
type Props = StudyProps & {
  contextId: string;
  contextSelect: (id: string) => void;
  layer?: Layer;
  focus: { id: string; step: number };
};
const nation = { x: 480, y: 298, k: 1 };
function bound(view: typeof nation) {
  const k = Math.max(1, Math.min(18, view.k));
  return {
    k,
    x: Math.max(480 / k, Math.min(960 - 480 / k, view.x)),
    y: Math.max(298 / k, Math.min(596 - 298 / k, view.y)),
  };
}
function labelValue(v: number | undefined | null, layer: Layer) {
  return v == null
    ? "No data"
    : v.toLocaleString("en-US", { maximumFractionDigits: 2 }) +
        layers[layer][1];
}
function ContextList({ data }: { data: ContextRow }) {
  return (
    <div className="context-list">
      {(
        [
          "mortalityRate",
          "asthmaPrev",
          "copdPrev",
          "smokingPrev",
          "pctPoverty",
          "pctUninsured",
          "pctNoHS",
          "mdRate",
          "rucc",
        ] as Layer[]
      ).map((key) => {
        const ci =
          key === "mortalityRate"
            ? data.mortalityCI
            : key === "asthmaPrev"
              ? data.asthmaPrevCI
              : key === "smokingPrev"
                ? data.smokingPrevCI
                : key === "copdPrev"
                  ? data.copdPrevCI
                  : null;
        return (
          <div key={key}>
            <span>{layers[key][0]}</span>
            <b>
              {key === "mortalityRate" && data.mortalityStatus === "suppressed"
                ? "Suppressed"
                : labelValue(data[key], key)}
            </b>
            {ci && (
              <small>
                95% CI {ci.join("–")}
                {key === "mortalityRate" && data.mortalityStatus === "unstable"
                  ? " · Unstable, <20 deaths"
                  : ""}
              </small>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function MapView({
  rows,
  names,
  update,
  spec,
  dailyA,
  layer,
  focus,
  contextId,
  contextSelect,
}: Props) {
  const source = useData<Shape>("/data/counties-10m.json");
  const [more, setMore] = useState(false);
  const context = useData<Context>(
    layer || more ? "/data/county_data.json" : undefined,
  );
  const geo = useMemo(
    () => (source.data ? geometry(source.data) : undefined),
    [source.data],
  );
  const [manual, setManual] = useState({ step: 0, view: nation });
  const [hover, setHover] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const drag = useRef<{
    x: number;
    y: number;
    init: typeof nation;
    moved: boolean;
  } | null>(null);
  const [table, setTable] = useState(false);
  const [filter, setFilter] = useState("");
  const focusShape = focus.id && geo?.counties.find((g) => g.id === focus.id);
  const selected = geo?.counties.find((g) => g.id === spec.a);
  const view =
    manual.step === focus.step
      ? manual.view
      : focusShape
        ? bound({ ...focusShape, k: Math.min(9, 300 / focusShape.size) })
        : nation;
  function camera(view: typeof nation) {
    setManual({ step: focus.step, view: bound(view) });
    setHover(null);
  }
  const metric = spec.metric,
    peak = spec.peak;
  const colors = useMemo(() => {
    const ramp = metric === "shift" && !layer ? divergent : ramps;
    const cuts = layer ? layers[layer][2] : limits[metric];
    const result: Record<string, string> = {};
    const assign = (id: string, v: number | null | undefined) => {
      if (v != null) result[id] = ramp[cuts.filter((c) => c <= v).length];
    };
    if (layer)
      Object.entries(context.data ?? {}).forEach(([id, row]) =>
        assign(id, row[layer]),
      );
    else
      Object.entries(rows).forEach(([id, r]) =>
        assign(id, metric === "peak" ? r[`peak${peak}`] : r[metric]),
      );
    return { result, ramp, cuts };
  }, [rows, metric, peak, layer, context.data]);
  const name = (id: string) =>
    names[id] ?? context.data?.[id]?.County_Name ?? "FIPS " + id;
  const value = (id: string) =>
    layer
      ? layer === "mortalityRate" &&
        context.data?.[id]?.mortalityStatus === "suppressed"
        ? "Suppressed"
        : labelValue(context.data?.[id]?.[layer], layer)
      : rows[id]
        ? formatted(spec, rows[id])
        : "Outside this county set";
  const row = rows[spec.a],
    n = Object.keys(colors.result).length;
  const label = layer
    ? layers[layer][0]
    : metrics[spec.metric] +
      (spec.metric === "shift"
        ? " · Mean rank minus median rank"
        : spec.metric === "peak"
          ? " · Top " + spec.peak + " days, %"
          : " · µg/m³");
  const max = Math.max(...dailyA, 1);
  const points = dailyA
    .map(
      (v, i) =>
        ((i * 300) / (dailyA.length - 1)).toFixed(2) +
        "," +
        (75 - (v / max) * 72).toFixed(2),
    )
    .join(" ");
  const compare = pathFor("compare", spec);
  const current = layer && contextId ? contextId : spec.a;
  function select(id: string) {
    if (names[id]) {
      update({ a: id });
    } else if (layer && context.data?.[id]) contextSelect(id);
  }
  const selectedContext = context.data?.[current];
  const sel =
    spec.a === current ? selected : geo?.counties.find((g) => g.id === current);
  if (source.error || context.error)
    return (
      <p role="alert">
        Unable to load geography or context.{" "}
        <button className="action" onClick={() => location.reload()}>
          Retry
        </button>
      </p>
    );
  return (
    <div className="atlas-grid">
      <section className="surface mapcard">
        <div className="mapheading">
          <div>
            <h2>{label}</h2>
            <small>
              {fmt(n)} {layer ? "context records" : "eligible counties"} ·{" "}
              {layer ? "Fixed period" : "Highest value ranks first"}
            </small>
          </div>
          <button className="action" onClick={() => setTable(!table)}>
            {table ? <MapIcon size={16} /> : <List size={16} />}
            {table ? "Map" : "Table"}
          </button>
        </div>
        {table ? (
          <div className="directory">
            <input
              aria-label="Filter county table"
              placeholder="Filter by county or FIPS"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>County</th>
                    <th>FIPS</th>
                    <th>Value</th>
                    {!layer && <th>Rank</th>}
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(colors.result)
                    .filter((id) =>
                      (name(id) + id)
                        .toLowerCase()
                        .includes(filter.toLowerCase()),
                    )
                    .sort((a, b) =>
                      layer
                        ? (context.data?.[b]?.[layer] ?? 0) -
                          (context.data?.[a]?.[layer] ?? 0)
                        : metricValue(spec, rows[b]) -
                          metricValue(spec, rows[a]),
                    )
                    .map((id) => (
                      <tr key={id}>
                        <td>
                          <button
                            onClick={() => {
                              select(id);
                              setTable(false);
                            }}
                          >
                            {name(id)}
                          </button>
                        </td>
                        <td>{id}</td>
                        <td>{value(id)}</td>
                        {!layer && <td>{rankLabel(spec, rows[id])}</td>}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <>
            <div className="viewport">
              {geo ? (
                <svg
                  viewBox="0 0 960 596"
                  className="map-svg"
                  role="img"
                  aria-label={
                    label + ". Use search or the table to select a county."
                  }
                  onPointerDown={(e) => {
                    drag.current = {
                      x: e.clientX,
                      y: e.clientY,
                      init: view,
                      moved: false,
                    };
                  }}
                  onPointerCancel={() => {
                    drag.current = null;
                    setHover(null);
                  }}
                  onPointerMove={(e) => {
                    const el = e.currentTarget,
                      rect = el.getBoundingClientRect(),
                      d = drag.current;
                    if (d && e.buttons) {
                      const dx = e.clientX - d.x,
                        dy = e.clientY - d.y;
                      if (Math.hypot(dx, dy) > 4) {
                        d.moved = true;
                        el.setPointerCapture(e.pointerId);
                      }
                      if (d.moved)
                        camera({
                          ...d.init,
                          x: d.init.x - (dx * 960) / rect.width / d.init.k,
                          y: d.init.y - (dy * 960) / rect.width / d.init.k,
                        });
                      return;
                    }
                    const id = (e.target as SVGElement).dataset.fips;
                    setHover(
                      id && e.pointerType !== "touch"
                        ? {
                            id,
                            x: e.clientX - rect.left,
                            y: e.clientY - rect.top,
                          }
                        : null,
                    );
                  }}
                  onPointerLeave={() => {
                    setHover(null);
                    if (!drag.current?.moved) drag.current = null;
                  }}
                  onClick={(e) => {
                    const id = (e.target as SVGElement).dataset.fips;
                    if (id && !drag.current?.moved) select(id);
                    drag.current = null;
                  }}
                  onPointerUp={() => {
                    if (!drag.current?.moved) drag.current = null;
                  }}
                >
                  <g
                    transform={`translate(480,298) scale(${view.k}) translate(${-view.x},${-view.y})`}
                  >
                    <Shapes geo={geo} colors={colors.result} />
                    {sel && (
                      <g pointerEvents="none">
                        <path
                          d={sel.d}
                          fill="none"
                          stroke="var(--pin)"
                          strokeWidth={2 / view.k}
                        />
                        <circle
                          cx={sel.x}
                          cy={sel.y}
                          r={6 / view.k}
                          fill="var(--pin)"
                          stroke="white"
                          strokeWidth={2 / view.k}
                        />
                      </g>
                    )}
                  </g>
                </svg>
              ) : (
                <div className="loading">Drawing counties…</div>
              )}
              {hover && (
                <div
                  className="tooltip"
                  style={{
                    left: `clamp(4px, ${hover.x + 14}px, 100% - 212px)`,
                    top: Math.max(0, hover.y - 76),
                  }}
                >
                  <strong>{name(hover.id)}</strong>
                  <span>{value(hover.id)}</span>
                </div>
              )}
              <div className="zoom">
                <button
                  aria-label="Zoom in"
                  onClick={() => camera({ ...view, k: view.k * 1.65 })}
                >
                  <Plus />
                </button>
                <button
                  aria-label="Zoom out"
                  onClick={() => camera({ ...view, k: view.k / 1.65 })}
                >
                  <Minus />
                </button>
                <button
                  aria-label="Focus selected county"
                  disabled={!sel}
                  onClick={() =>
                    sel && camera({ ...sel, k: Math.min(9, 300 / sel.size) })
                  }
                >
                  <Focus />
                </button>
                <button aria-label="Reset zoom" onClick={() => camera(nation)}>
                  <RotateCcw />
                </button>
              </div>
            </div>
            <div className="legend">
              <div>
                <div className="swatches">
                  {colors.ramp.map((c) => (
                    <span key={c} style={{ background: c }} />
                  ))}
                </div>
                <div className="ticks">
                  {colors.cuts.map((v) => (
                    <span key={v}>{v}</span>
                  ))}
                </div>
              </div>
              <small>
                <i />
                No data
              </small>
            </div>
          </>
        )}
      </section>
      <aside className="surface profile" aria-label="Selected county">
        <div className="eyebrow">
          <MapPin size={14} />
          FIPS {current}
        </div>
        <h2 aria-live="polite">{name(current).split(", ")[0]}</h2>
        <p>
          {name(current).split(", ").at(-1)}
          {layer ? "" : " · " + spec.year}
        </p>
        {layer ? (
          <>
            <h3 className="reading">{value(current)}</h3>
            <p>{label}</p>
            {!sel && (
              <p className="alert">
                This geography is outside the atlas projection or lacks a
                matching polygon.
              </p>
            )}
          </>
        ) : row ? (
          <>
            <div className="measure">
              <strong>{formatted(spec, row)}</strong>
              <div>
                {rankLabel(spec, row)}
                {spec.metric !== "shift" && " of " + fmt(n)}
              </div>
            </div>
            <div className="spark">
              <small>Daily PM₂.₅ · µg/m³</small>
              <small>{dailyA.length} days</small>
              <svg
                viewBox="0 0 300 79"
                role="img"
                aria-label={`Daily modeled concentration, maximum ${max.toFixed(2)} micrograms per cubic meter`}
              >
                <polygon
                  points={"0,75 " + points + " 300,75"}
                  fill="var(--tint)"
                />
                <polyline
                  points={points}
                  stroke="var(--accent)"
                  fill="none"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
              <small>Jan</small>
              <small>Dec</small>
            </div>
            <dl>
              {[
                ["Annual mean", row.mean.toFixed(2) + " µg/m³"],
                ["Median day", row.median.toFixed(2) + " µg/m³"],
                [
                  "Top " + spec.peak + " days’ share",
                  row[`peak${spec.peak}`].toFixed(2) + "%",
                ],
                ["Rank change", signed(row.shift)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="alert">
            No complete series for this county set and weighting. Try the
            selected-year set or another year.
          </p>
        )}
        {current === spec.a && (
          <Link prefetch={false} href={compare} className="primary">
            Compare daily profiles
            <ArrowRight size={16} />
          </Link>
        )}
        <details
          open={!!layer || more}
          onToggle={(e) => {
            if (!layer) setMore(e.currentTarget.open);
          }}
          key={layer ?? "context"}
        >
          <summary>Health & population context</summary>
          {selectedContext ? (
            <ContextList data={selectedContext} />
          ) : (
            <p>{context.data ? "No matching geography." : "Loading…"}</p>
          )}
        </details>
      </aside>
      <p className="note">
        {layer
          ? "Context uses its own source periods and geographic coverage. Rates describe populations."
          : spec.metric === "shift"
            ? "Positive values mean a higher position by median than by mean. Each county carries the same weight."
            : "The map shows modeled county concentrations. It cannot identify individual exposure or the cause of a peak."}{" "}
        <Link href={pathFor("sources", spec)}>Coverage & methods</Link>
      </p>
    </div>
  );
}
