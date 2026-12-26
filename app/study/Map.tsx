import Skeleton from "./Skeleton";
import {
  useMemo,
  useState,
  useRef,
  memo,
  type ReactNode,
  useEffect,
} from "react";
import Link from "next/link";
import { geometry, limits, ramps, type Shape } from "./geography";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react/dist/csr/ArrowsLeftRight";
import { CalendarIcon } from "@phosphor-icons/react/dist/csr/Calendar";
import { CaretUpIcon } from "@phosphor-icons/react/dist/csr/CaretUp";
import { ChartBarIcon } from "@phosphor-icons/react/dist/csr/ChartBar";
import { CrosshairIcon } from "@phosphor-icons/react/dist/csr/Crosshair";
import { CurrencyDollarIcon } from "@phosphor-icons/react/dist/csr/CurrencyDollar";
import { DotsSixVerticalIcon } from "@phosphor-icons/react/dist/csr/DotsSixVertical";
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat";
import { HouseIcon } from "@phosphor-icons/react/dist/csr/House";
import { ListBulletsIcon } from "@phosphor-icons/react/dist/csr/ListBullets";
import { MagnifyingGlassMinusIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlassMinus";
import { MagnifyingGlassPlusIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlassPlus";
import { MapTrifoldIcon } from "@phosphor-icons/react/dist/csr/MapTrifold";
import { ScalesIcon } from "@phosphor-icons/react/dist/csr/Scales";
import { ShareNetworkIcon } from "@phosphor-icons/react/dist/csr/ShareNetwork";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/dist/csr/SlidersHorizontal";
import { StackIcon } from "@phosphor-icons/react/dist/csr/Stack";
import { TrendUpIcon } from "@phosphor-icons/react/dist/csr/TrendUp";
import { UsersIcon } from "@phosphor-icons/react/dist/csr/Users";
import { WindIcon } from "@phosphor-icons/react/dist/csr/Wind";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";
import {
  years,
  type StudyProps,
  type Row,
  type StudySpec,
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
import DailyTrace from "./DailyTrace";
import { useData } from "./data";

import { motion, useReducedMotion } from "motion/react";
import { Popover } from "./Header";
import { AnimatedBackground } from "../motion-primitives/animated-background";
import { AnimatedNumber } from "../motion-primitives/animated-number";
import { AnimatedGroup } from "../motion-primitives/animated-group";
import { Disclosure } from "../motion-primitives/disclosure";
import { TextMorph } from "../motion-primitives/text-morph";

const divergent = [
  "#b91c1c",
  "#f87171",
  "#fdba74",
  "#f5ebd6",
  "#93c5fd",
  "#3b82f6",
  "#1d4ed8",
];
const contextRamps: Partial<Record<Layer, string[]>> = {
  mortalityRate: [
    "#eff6ff",
    "#bfdbfe",
    "#93c5fd",
    "#60a5fa",
    "#3b82f6",
    "#2563eb",
    "#1e40af",
  ],
  asthmaPrev: [
    "#fdf4ff",
    "#f5d0fe",
    "#f0abfc",
    "#e879f9",
    "#d946ef",
    "#c026d3",
    "#86198f",
  ],
  copdPrev: [
    "#f0fdfa",
    "#99f6e4",
    "#5eead4",
    "#2dd4bf",
    "#14b8a6",
    "#0d9488",
    "#115e59",
  ],
  smokingPrev: [
    "#fff7ed",
    "#fed7aa",
    "#fdba74",
    "#fb923c",
    "#f97316",
    "#ea580c",
    "#9a3412",
  ],
  rucc: [
    "#f5f3ff",
    "#ddd6fe",
    "#c4b5fd",
    "#a78bfa",
    "#8b5cf6",
    "#7c3aed",
    "#5b21b6",
  ],
  mdRate: [
    "#f0fdf4",
    "#bbf7d0",
    "#86efac",
    "#4ade80",
    "#22c55e",
    "#16a34a",
    "#14532d",
  ],
};
const contextDefault = [
  "#f8fafc",
  "#e2e8f0",
  "#cbd5e1",
  "#94a3b8",
  "#64748b",
  "#475569",
  "#0f172a",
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
// Align a small label to the county center. SVG preserves its aspect ratio, so
// both coordinates use the smaller of the horizontal and vertical scales.
function CountyLabel({
  county,
  name,
}: {
  county: ReturnType<typeof geometry>["counties"][number];
  name: string;
}) {
  const right = county.x < 480;
  const x = county.x - 480;
  const y = county.y - 298;
  return (
    <div
      className={"county-label " + (right ? "east" : "west")}
      aria-hidden
      style={{
        left: "calc(50% + " + x + " * var(--map-unit))",
        top: "calc(50% + " + y + " * var(--map-unit))",
      }}
    >
      <span>{name.split(",")[0]}</span>
    </div>
  );
}

function RankSummary({
  row,
  spec,
  n,
}: {
  row: Row;
  spec: StudySpec;
  n: number;
}) {
  if (spec.metric === "shift")
    return (
      <div className="measure">
        <ArrowsLeftRightIcon size={18} />
        <div>
          <span>Annual mean → median rank</span>
          <strong>{rankLabel(spec, row)}</strong>
        </div>
        <b>of {fmt(n)}</b>
      </div>
    );
  const position = (row[`${spec.metric}Rank`] - 1) / Math.max(1, n - 1);
  return (
    <div className="measure county-rank">
      <div>
        <span>
          {spec.metric === "peak" ? "Peak share" : metrics[spec.metric]} rank
        </span>
        <strong>
          {rankLabel(spec, row)} <small>of {fmt(n)}</small>
        </strong>
      </div>
      <div className="rank-axis" aria-hidden="true">
        <div>
          <motion.i
            initial={false}
            animate={{ left: position * 100 + "%" }}
            transition={{ duration: 0.2 }}
          />
        </div>
        <small>Highest</small>
        <small>Lowest</small>
      </div>
    </div>
  );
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
        stroke="var(--state-border)"
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
    </>
  );
});
type Props = StudyProps & {
  loading: boolean;
  search: ReactNode;
  picker: ReactNode;
  controls: ReactNode;
  collapsed: boolean;
  sheet: boolean;
  setSheet: (show: boolean) => void;
  reveal: () => void;
  simple: boolean;
  share: () => void;
  contextId: string;
  contextSelect: (id: string) => void;
  layer?: Layer;
  focus: { id: string; step: number };
};
// Reuse the projected paths when navigating back to the atlas.
const projections = new WeakMap<Shape, ReturnType<typeof geometry>>();
function projectedMap(shape: Shape) {
  let cached = projections.get(shape);
  if (!cached) {
    cached = geometry(shape);
    projections.set(shape, cached);
  }
  return cached;
}

const nation = { x: 480, y: 298, k: 1 };
function bound(view: typeof nation) {
  const k = Math.max(1, Math.min(18, view.k));
  return {
    k,
    x: Math.max(480 / k, Math.min(960 - 480 / k, view.x)),
    y: Math.max(298 / k, Math.min(596 - 298 / k, view.y)),
  };
}
type Contact = { clientX: number; clientY: number };

function gesturePoints(contacts: Map<number, Contact>) {
  const [a, b = a] = contacts.values();
  return {
    x: (a.clientX + b.clientX) / 2,
    y: (a.clientY + b.clientY) / 2,
    distance: Math.max(
      1,
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    ),
  };
}

function useMapGestures(
  view: typeof nation,
  camera: (next: typeof nation) => void,
) {
  const contacts = useRef(new Map<number, Contact>());
  const start = useRef<{
    points: ReturnType<typeof gesturePoints>;
    view: typeof nation;
    inverse: DOMMatrix;
  } | null>(null);
  const moved = useRef(false);
  const latest = useRef(view);

  // Rebase whenever a finger joins or leaves, including pinch to single-finger pan.
  function rebase(svg: SVGSVGElement) {
    svg.toggleAttribute("data-gesturing", contacts.current.size > 0);
    const matrix = svg.getScreenCTM();
    start.current =
      contacts.current.size && matrix
        ? {
            points: gesturePoints(contacts.current),
            view: latest.current,
            inverse: matrix.inverse(),
          }
        : null;
  }
  function down(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    if (!contacts.current.size) {
      latest.current = view;
      moved.current = false;
    } else moved.current = true;
    contacts.current.set(e.pointerId, {
      clientX: e.clientX,
      clientY: e.clientY,
    });
    // Capture on the original shape so a stationary tap still clicks that county.
    (e.target as Element).setPointerCapture(e.pointerId);
    rebase(e.currentTarget);
  }
  function move(e: React.PointerEvent<SVGSVGElement>) {
    const base = start.current;
    if (!base || !contacts.current.has(e.pointerId)) return false;
    contacts.current.set(e.pointerId, {
      clientX: e.clientX,
      clientY: e.clientY,
    });
    const now = gesturePoints(contacts.current);
    const then = base.points;
    if (!moved.current && Math.hypot(now.x - then.x, now.y - then.y) < 4)
      return true;
    moved.current = true;
    const k = Math.min(
      18,
      Math.max(1, (base.view.k * now.distance) / then.distance),
    );
    const a = new DOMPoint(then.x, then.y).matrixTransform(base.inverse);
    const b = new DOMPoint(now.x, now.y).matrixTransform(base.inverse);
    latest.current = bound({
      k,
      x: base.view.x + (a.x - nation.x) / base.view.k - (b.x - nation.x) / k,
      y: base.view.y + (a.y - nation.y) / base.view.k - (b.y - nation.y) / k,
    });
    camera(latest.current);
    return true;
  }
  function end(e: React.PointerEvent<SVGSVGElement>) {
    if (!contacts.current.delete(e.pointerId)) return;
    if (e.type !== "pointerup") moved.current = true;
    rebase(e.currentTarget);
  }
  return { down, move, end, moved };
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
  loading,
  search,
  picker,
  controls,
  collapsed,
  sheet,
  setSheet,
  reveal,
  simple,
  share,
}: Props) {
  const source = useData<Shape>("/data/counties-10m.json");
  const [tab, setTab] = useState("overview");
  const [width, setWidth] = useState(420);
  const [legend, showLegend] = useState(true);
  const [states, showStates] = useState(true);
  const [borders, showBorders] = useState(true);
  const [tips, showTips] = useState(true);
  const reduced = useReducedMotion();
  const profile = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const w = Number(localStorage.getItem("usseer_sidebar_width"));
        if (w >= 300 && w <= 800) setWidth(w);
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function resize(value: number) {
    const w = Math.max(
      300,
      Math.min(800, Math.floor(window.innerWidth * 0.5), value),
    );
    setWidth(w);
    try {
      localStorage.setItem("usseer_sidebar_width", String(w));
    } catch {}
  }
  useEffect(() => {
    if (!sheet) return;
    const node = profile.current;
    node?.focus();
    const trigger = opener.current;
    const header = document.querySelector<HTMLElement>(".sitehead");
    if (header) header.inert = true;
    if (trigger) trigger.inert = true;
    const media = matchMedia("(max-width:767px)");
    const dismiss = () => setSheet(false);
    media.addEventListener("change", dismiss);
    return () => {
      media.removeEventListener("change", dismiss);
      if (header) header.inert = false;
      if (trigger) trigger.inert = false;
      trigger?.focus();
    };
  }, [sheet, setSheet]);

  const context = useData<Context>(
    layer || tab === "health" ? "/data/county_data.json" : undefined,
  );
  const geo = useMemo(
    () => (source.data ? projectedMap(source.data) : undefined),
    [source.data],
  );
  const [manual, setManual] = useState({ step: 0, view: nation });
  const [hover, setHover] = useState<{
    id: string;
    x: number;
    y: number;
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
  const gesture = useMapGestures(view, camera);
  const metric = spec.metric,
    peak = spec.peak;
  const colors = useMemo(() => {
    const ramp = layer
      ? (contextRamps[layer] ?? contextDefault)
      : metric === "shift"
        ? divergent
        : ramps;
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
  const compare = pathFor("compare", spec);
  const current = layer && contextId ? contextId : spec.a;
  function select(id: string) {
    if (names[id]) {
      setTab("overview");
      reveal();
      update({ a: id });
    } else if (layer && context.data?.[id]) contextSelect(id);
  }
  const selectedContext = context.data?.[current];
  const sel =
    spec.a === current ? selected : geo?.counties.find((g) => g.id === current);
  if (source.error || (layer && context.error))
    return (
      <p role="alert">
        Unable to load geography or context.{" "}
        <button className="action" onClick={() => location.reload()}>
          Retry
        </button>
      </p>
    );
  const health = !!layer || tab === "health";
  const category = layer ? "health" : tab;
  const tabLabels = [
    ["overview", "Overview"],
    ["health", "Health & census"],
    ["methods", "Methods"],
  ];
  return (
    <div
      className={
        "atlas-grid" +
        (collapsed ? " collapsed" : "") +
        (sheet ? " sheet-open" : "")
      }
      onKeyDown={(e) => {
        if (e.key === "Escape") setSheet(false);
      }}
    >
      <section
        className="surface mapcard"
        aria-label="County map"
        inert={sheet}
      >
        {loading && (
          <div className="loading-layer">
            <Skeleton kind="geography" />
          </div>
        )}
        <div className="mapheads">
          {search}
          {picker}
        </div>
        {table ? (
          <div className="directory">
            <div className="lineup">
              <b>{label}</b>
              <button className="action" onClick={() => setTable(false)}>
                <MapTrifoldIcon size={16} /> Map
              </button>
            </div>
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
            <div
              className={
                "viewport" +
                (states ? "" : " no-states") +
                (borders ? "" : " no-borders")
              }
            >
              {geo ? (
                <div
                  className={"map-stage" + (view.k === 1 ? " national" : "")}
                >
                  <svg
                    viewBox="0 0 960 596"
                    className="map-svg"
                    role="img"
                    aria-label={
                      label + ". Use search or the table to select a county."
                    }
                    onWheel={(e) => {
                      if (e.ctrlKey || e.metaKey) return;
                      const point = new DOMPoint(
                        e.clientX,
                        e.clientY,
                      ).matrixTransform(
                        e.currentTarget.getScreenCTM()?.inverse(),
                      );
                      const k = bound({
                        ...view,
                        k: view.k * Math.exp(-0.0018 * e.deltaY),
                      }).k;
                      camera({
                        k,
                        x: view.x + (point.x - 480) * (1 / view.k - 1 / k),
                        y: view.y + (point.y - 298) * (1 / view.k - 1 / k),
                      });
                    }}
                    onPointerDown={gesture.down}
                    onPointerUp={gesture.end}
                    onLostPointerCapture={gesture.end}
                    onPointerCancel={(e) => {
                      gesture.end(e);
                      setHover(null);
                    }}
                    onPointerMove={(e) => {
                      if (gesture.move(e)) return;
                      const el = e.currentTarget;
                      const id = (e.target as SVGElement).dataset.fips;
                      const frame = el
                        .closest(".viewport")!
                        .getBoundingClientRect();
                      setHover(
                        id && e.pointerType !== "touch"
                          ? {
                              id,
                              x: e.clientX - frame.left,
                              y: e.clientY - frame.top,
                            }
                          : null,
                      );
                    }}
                    onPointerLeave={() => setHover(null)}
                    onClick={(e) => {
                      const id = (e.target as SVGElement).dataset.fips;
                      if (id && !gesture.moved.current) select(id);
                    }}
                  >
                    <g
                      transform={`translate(480,298) scale(${view.k}) translate(${-view.x},${-view.y})`}
                    >
                      <Shapes geo={geo} colors={colors.result} />
                      {sel && (
                        <g
                          pointerEvents="none"
                          fill="none"
                          strokeLinejoin="round"
                          className="county-outline"
                          data-selected-fips={current}
                        >
                          <path
                            d={sel.d}
                            stroke="#fff9ea"
                            vectorEffect="non-scaling-stroke"
                            strokeWidth="4"
                          />
                          <path
                            d={sel.d}
                            stroke="#251f14"
                            vectorEffect="non-scaling-stroke"
                            strokeWidth="1.9"
                          />
                        </g>
                      )}
                    </g>
                  </svg>
                  {sel && view.k === 1 && (!hover || !tips) && (
                    <CountyLabel
                      key={current}
                      county={sel}
                      name={name(current)}
                    />
                  )}
                </div>
              ) : (
                !loading && <Skeleton kind="geography" />
              )}

              {tips && hover && (
                <div
                  className="tooltip"
                  style={{
                    left: `clamp(4px, ${hover.x + 14}px, 100% - 222px)`,
                    top: Math.max(0, hover.y - 52),
                  }}
                >
                  <i
                    style={{
                      background: colors.result[hover.id] ?? "var(--empty)",
                    }}
                  />
                  <strong>{name(hover.id)}</strong>
                  <span>{value(hover.id)}</span>
                </div>
              )}
              <div className="zoom float">
                <button
                  aria-label="Zoom in"
                  title="Zoom in"
                  onClick={() => camera({ ...view, k: view.k * 1.65 })}
                >
                  <MagnifyingGlassPlusIcon />
                </button>
                <button
                  aria-label="Zoom out"
                  title="Zoom out"
                  onClick={() => camera({ ...view, k: view.k / 1.65 })}
                >
                  <MagnifyingGlassMinusIcon />
                </button>
                <button
                  aria-label="Reset zoom"
                  title="Reset view"
                  onClick={() => camera(nation)}
                >
                  <HouseIcon />
                </button>
                <hr />
                <Popover
                  className="mapsettings"
                  label="Map settings"
                  trigger={<SlidersHorizontalIcon />}
                >
                  <div className="eyebrow">
                    <StackIcon weight="duotone" size={13} />
                    Map appearance
                  </div>
                  <label>
                    State borders
                    <input
                      type="checkbox"
                      checked={states}
                      onChange={() => showStates(!states)}
                    />
                  </label>
                  <label>
                    County borders
                    <input
                      type="checkbox"
                      checked={borders}
                      onChange={() => showBorders(!borders)}
                    />
                  </label>
                  <label>
                    Legend
                    <input
                      type="checkbox"
                      checked={legend}
                      onChange={() => showLegend(!legend)}
                    />
                  </label>
                  <label>
                    Hover details
                    <input
                      type="checkbox"
                      checked={tips}
                      onChange={() => showTips(!tips)}
                    />
                  </label>
                </Popover>
                <button
                  aria-label="Table"
                  title="County table"
                  onClick={() => {
                    setHover(null);
                    setTable(true);
                  }}
                >
                  <ListBulletsIcon />
                </button>
              </div>
            </div>
            {legend && (
              <div className="legend float">
                <div className="lineup">
                  <b>
                    {layer
                      ? label
                      : spec.metric === "shift"
                        ? "Mean rank − median rank"
                        : spec.metric === "peak"
                          ? "Top " + spec.peak + " days’ share (%)"
                          : "PM₂.₅ " +
                            metrics[spec.metric].toLowerCase() +
                            " (µg/m³)"}
                  </b>
                  <small>
                    <i />
                    No data
                  </small>
                </div>
                <div className="swatches">
                  {colors.ramp.map((c, i) => (
                    <span
                      key={c}
                      style={{ background: c }}
                      title={
                        (i ? "≥ " + colors.cuts[i - 1] : "") +
                        (i < colors.cuts.length ? " < " + colors.cuts[i] : "")
                      }
                    />
                  ))}
                </div>
                <div className="ticks">
                  {colors.cuts.map((v) => (
                    <span
                      key={v}
                      style={{ width: 100 / colors.ramp.length + "%" }}
                    >
                      {v}
                    </span>
                  ))}
                </div>
                <div className="coverage">
                  <AnimatedNumber value={n} />{" "}
                  {layer ? "context records" : "eligible counties"}
                  {!layer && spec.weight === "population"
                    ? " · Pop. weighted"
                    : ""}
                </div>
              </div>
            )}
            {!layer ? (
              <Popover
                label="Timeline"
                className="timeline float"
                trigger={
                  <>
                    <CalendarIcon weight="duotone" />
                    <span>
                      STUDY YEAR
                      <TextMorph as="b">{String(spec.year)}</TextMorph>
                    </span>
                    <CaretUpIcon />
                  </>
                }
              >
                <div className="eyebrow">Study year</div>
                <div className="segments">
                  <AnimatedBackground value={String(spec.year)}>
                    {years.map((y) => (
                      <button
                        key={y}
                        data-id={String(y)}
                        aria-pressed={y === spec.year}
                        onClick={() => update({ year: y })}
                      >
                        {y}
                      </button>
                    ))}
                  </AnimatedBackground>
                </div>
                {!sheet && controls}
              </Popover>
            ) : (
              <div className="return">{controls}</div>
            )}
          </>
        )}
      </section>
      <h2 className="sheet-title">
        <button
          className="sheet-button primary"
          ref={opener}
          aria-expanded={sheet}
          onClick={() => setSheet(true)}
        >
          <ChartBarIcon weight="duotone" size={15} />
          {name(current).split(",")[0]}
          <CaretUpIcon size={14} />
        </button>
      </h2>
      {sheet && (
        <button
          aria-label="Dismiss county panel"
          className="scrim"
          onClick={() => setSheet(false)}
        />
      )}
      <div
        className="resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="County panel width"
        aria-valuemin={300}
        aria-valuemax={800}
        aria-valuenow={width}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            resize(width + (e.key === "ArrowLeft" ? 20 : -20));
          }
        }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            resize(Math.round(window.innerWidth - e.clientX - 27));
        }}
      >
        <DotsSixVerticalIcon size={11} />
      </div>
      <aside
        ref={profile}
        tabIndex={-1}
        style={{ width }}
        className="surface profile"
        role={sheet ? "dialog" : undefined}
        aria-modal={sheet || undefined}
        aria-label="Selected county"
      >
        <div className="profile-head">
          <div className="lineup">
            <span className="fips">FIPS {current}</span>
            <div className="county-actions">
              {!table && (
                <button
                  aria-label="Focus selected county"
                  title="Focus selected county"
                  disabled={!sel}
                  onClick={() => {
                    if (!sel) return;
                    camera({ ...sel, k: Math.min(9, 300 / sel.size) });
                    if (sheet) setSheet(false);
                  }}
                >
                  <CrosshairIcon size={15} />
                </button>
              )}
              <button
                onClick={share}
                aria-label="Copy county link"
                title="Copy county link"
              >
                <ShareNetworkIcon size={14} />
              </button>
              {current === spec.a && (
                <Link
                  aria-label="Compare daily profiles"
                  prefetch={false}
                  href={compare}
                >
                  <ScalesIcon size={14} />
                  Compare
                </Link>
              )}
              <button
                className="close-sheet"
                aria-label="Close county panel"
                onClick={() => setSheet(false)}
              >
                <XIcon size={16} />
              </button>
            </div>
          </div>
          <h2 aria-live="polite">{name(current)}</h2>
          <p>
            {layer
              ? "Health and population context"
              : spec.year +
                " · " +
                (spec.weight === "county"
                  ? "County mean"
                  : "Population weighted") +
                " · " +
                (spec.cohort === "fixed" ? "All five years" : "Selected year")}
          </p>
        </div>
        <div className="profile-scroll" key={current}>
          {!layer && (
            <div className="segments county-tabs">
              <AnimatedBackground value={category}>
                {tabLabels.map(([k, title]) => (
                  <button
                    data-id={k}
                    key={k}
                    aria-pressed={category === k}
                    onClick={() => setTab(k)}
                  >
                    {title}
                  </button>
                ))}
              </AnimatedBackground>
            </div>
          )}
          <motion.div
            key={category}
            className="county-body"
            initial={reduced ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {simple && (
              <p className="explain">
                {health
                  ? "These estimates describe groups of people in the same area. Each measure may cover different years."
                  : "The mean averages every day, so a few high days can push it up. The median is the middle day after sorting values from low to high. Rank 1 is the highest."}
              </p>
            )}
            {health ? (
              <>
                {layer && (
                  <>
                    <div className="measure">
                      <HeartbeatIcon weight="duotone" size={18} />
                      <div>
                        <span>{label}</span>
                        <strong>{value(current)}</strong>
                      </div>
                    </div>
                    {!sel && (
                      <p className="alert">
                        This geography is outside the atlas projection or lacks
                        a matching polygon.
                      </p>
                    )}
                  </>
                )}
                {selectedContext ? (
                  <>
                    <div className="metric-grid">
                      <div>
                        <span>
                          <UsersIcon weight="duotone" />
                          Population
                        </span>
                        <b>
                          {selectedContext.population == null
                            ? "No data"
                            : fmt(selectedContext.population)}
                        </b>
                      </div>
                      <div>
                        <span>
                          <CurrencyDollarIcon weight="duotone" />
                          Median income
                        </span>
                        <b>
                          {selectedContext.medianIncome == null
                            ? "No data"
                            : "$" + fmt(selectedContext.medianIncome)}
                        </b>
                      </div>
                    </div>
                    <ContextList data={selectedContext} />
                  </>
                ) : context.error || context.data ? (
                  <p>
                    {context.error
                      ? "Context unavailable."
                      : "No matching geography."}
                  </p>
                ) : (
                  <Skeleton kind="county" />
                )}
              </>
            ) : tab === "methods" ? (
              <>
                <h3>How to read this map</h3>
                <p>
                  {label} · {fmt(n)} eligible counties. Higher values rank
                  first. Counties with equal values share a rank.
                </p>
                <p>
                  Peak share is the percentage of the annual sum on the{" "}
                  {spec.peak} highest days. Rank change subtracts median rank
                  from mean rank.
                </p>
                <p>
                  County means and population-weighted estimates use different
                  spatial weights. The five-year set requires complete daily
                  data in every study year.
                </p>
              </>
            ) : loading ? (
              <Skeleton kind="county" />
            ) : row ? (
              <>
                <RankSummary row={row} spec={spec} n={n} />
                <AnimatedGroup
                  className="metric-grid"
                  variants={{
                    container: {
                      visible: { transition: { staggerChildren: 0.04 } },
                    },
                    item: {
                      hidden: { opacity: 0, y: 3 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.18 },
                      },
                    },
                  }}
                >
                  <button
                    aria-pressed={spec.metric === "mean"}
                    onClick={() => update({ metric: "mean" })}
                  >
                    <span>
                      <WindIcon weight="duotone" />
                      Annual mean
                    </span>
                    <b>
                      {row.mean.toFixed(2)} <small>µg/m³</small>
                    </b>
                  </button>
                  <button
                    aria-pressed={spec.metric === "median"}
                    onClick={() => update({ metric: "median" })}
                  >
                    <span>
                      <CalendarIcon weight="duotone" />
                      Median day
                    </span>
                    <b>
                      {row.median.toFixed(2)} <small>µg/m³</small>
                    </b>
                  </button>
                  <button
                    aria-pressed={spec.metric === "peak"}
                    onClick={() => update({ metric: "peak" })}
                  >
                    <span>
                      <TrendUpIcon weight="duotone" />
                      Top {spec.peak} days’ share
                    </span>
                    <b>{row[`peak${spec.peak}`].toFixed(2)}%</b>
                  </button>
                  <button
                    aria-pressed={spec.metric === "shift"}
                    onClick={() => update({ metric: "shift" })}
                  >
                    <span>
                      <ArrowsLeftRightIcon />
                      Rank change
                    </span>
                    <b>{signed(row.shift)}</b>
                  </button>
                </AnimatedGroup>
                <DailyTrace
                  values={dailyA}
                  key={spec.year + spec.weight}
                  year={spec.year}
                />
                {sheet && (
                  <Disclosure
                    className="definition"
                    trigger={
                      <>
                        Calculation settings
                        <CaretUpIcon size={14} />
                      </>
                    }
                  >
                    {controls}
                  </Disclosure>
                )}
              </>
            ) : (
              <p className="alert">
                No complete series for this county set and weighting. Try the
                selected-year set or another year.
              </p>
            )}
            <p className="note">
              {layer
                ? "Context uses its own source periods and geographic coverage. Rates describe populations."
                : spec.metric === "shift"
                  ? "Positive values mean a higher position by median than by mean. Each county carries the same weight."
                  : "The map shows modeled county concentrations. It cannot identify individual exposure or the cause of a peak."}{" "}
              <Link href={pathFor("sources", spec) + "#coverage"}>
                Coverage & methods
              </Link>
            </p>
          </motion.div>
        </div>
      </aside>
    </div>
  );
}
