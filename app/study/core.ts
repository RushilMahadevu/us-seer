export const VERSION = "pm25-v1";
export const years = [2018, 2019, 2020, 2021, 2022];
export const metrics = {
  mean: "Annual mean",
  median: "Median day",
  peak: "Peak days’ share",
  shift: "Rank change",
};
export const contextLayers = {
  mortalityRate: "Respiratory mortality",
  asthmaPrev: "Current asthma",
  copdPrev: "COPD",
  smokingPrev: "Smoking",
  pctPoverty: "Poverty",
  pctUninsured: "Uninsured",
  pctNoHS: "No diploma",
  mdRate: "Physicians by state",
  rucc: "Rural–urban code",
};
export type Layer = keyof typeof contextLayers;
export type StudySpec = {
  version: typeof VERSION;
  a: string;
  b: string;
  year: number;
  weight: "county" | "population";
  metric: keyof typeof metrics;
  peak: 5 | 10 | 20;
  cohort: "fixed" | "annual";
  day: string;
  tolerance: number;
  reduction: number;
};
export const defaults: StudySpec = {
  version: VERSION,
  a: "32031",
  b: "32003",
  year: 2020,
  weight: "county",
  metric: "mean",
  peak: 10,
  cohort: "fixed",
  day: "2020-09-13",
  tolerance: 0.15,
  reduction: 0,
};
export type Summary = {
  mean: number;
  median: number;
  peak5: number;
  peak10: number;
  peak20: number;
  full: boolean;
};
export type Row = Summary & {
  meanRank: number;
  medianRank: number;
  peakRank: number;
  shift: number;
};
export type StudyProps = {
  spec: StudySpec;
  update: (patch: Partial<StudySpec>) => void;
  rows: Record<string, Row>;
  names: Record<string, string>;
  dailyA: number[];
  dailyB: number[];
};
export type Daily = Record<number, Record<StudySpec["weight"], number[]>>;
export type Panel = "map" | "compare" | "lab" | "sources";
export type ContextRow = Partial<Record<Layer, number | null>> & {
  County_Name: string;
  population: number;
  medianIncome: number | null;
  mortalityStatus: string;
  mortalityCI?: number[];
  asthmaPrevCI?: number[];
  copdPrevCI?: number[];
  smokingPrevCI?: number[];
};
export type Context = Record<string, ContextRow>;
export const fmt = (n: number) => n.toLocaleString("en-US");
export const signed = (n: number) => (n > 0 ? "+" + fmt(n) : fmt(n));
export function parse(query: URLSearchParams): StudySpec {
  const version = query.get("version") ?? query.get("v") ?? VERSION;
  if (version !== VERSION)
    throw new Error(
      "This study version is unavailable. The original results have not been substituted.",
    );
  const request = (key: string, fallback: string) => query.get(key) ?? fallback;
  const a = request("a", request("fips", defaults.a)),
    b = request("b", a === defaults.b ? defaults.a : defaults.b);
  const year = Number(request("year", "2020"));
  if (!years.includes(year))
    throw new Error(
      "Daily predictions are available for 2018–2022. This year is outside that period.",
    );
  if (![a, b].every((id) => /^\d{5}$/.test(id)) || a === b)
    throw new Error("Choose two different five-digit county codes.");
  const metric = request("metric", "mean").replace(/^pm25(Avg)?$/i, "mean");
  const weight = request("weight", "county"),
    cohort = request("cohort", "fixed");
  const day = request("day", year + "-09-13");
  const reduction = Number(request("reduction", "0"));
  const peak = Number(request("peak", "10")),
    tolerance = Number(request("tolerance", "0.15"));
  if (
    !Number.isInteger(reduction) ||
    reduction < 0 ||
    reduction > 100 ||
    !Object.hasOwn(metrics, metric) ||
    (weight !== "county" && weight !== "population") ||
    (cohort !== "annual" && cohort !== "fixed") ||
    (peak !== 5 && peak !== 10 && peak !== 20) ||
    ![0.05, 0.15, 0.5, 1].includes(tolerance) ||
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    !day.startsWith(year + "-") ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    throw new Error(
      "This link contains unsupported analysis settings or an invalid date.",
    );
  return {
    version,
    a,
    b,
    year,
    weight,
    cohort,
    metric: metric as StudySpec["metric"],
    peak,
    day,
    tolerance,
    reduction,
  };
}
export function revised(spec: StudySpec, patch: Partial<StudySpec>) {
  const next = { ...spec, ...patch };
  if (patch.year && !patch.day) {
    const day = next.year + spec.day.slice(4);
    next.day = new Date(day).toISOString().startsWith(day)
      ? day
      : next.year + "-02-28";
  }
  if (next.a === next.b) {
    if (patch.a) next.b = spec.a;
    else next.a = spec.b;
  }
  return next;
}
export function pathFor(
  panel: Panel,
  spec: StudySpec,
  extra: Record<string, string> = {},
) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...spec, ...extra }))
    q.set(k, String(v));
  return "/" + panel + "?" + q.toString();
}
export function rank(
  table: Record<string, Summary>,
  cohort: StudySpec["cohort"],
  peak: StudySpec["peak"],
) {
  const entries = Object.entries(table).filter(
    ([, r]) => cohort === "annual" || r.full,
  );
  function ranks(key: "mean" | "median" | "peak5" | "peak10" | "peak20") {
    const sorted = entries.map(([, row]) => row[key]).sort((x, y) => y - x);
    const index = new Map<number, number>();
    sorted.forEach((v, i) => {
      if (!index.has(v)) index.set(v, i + 1);
    });
    return (row: Summary) => index.get(row[key])!;
  }
  const a = ranks("mean"),
    b = ranks("median"),
    c = ranks(`peak${peak}`);
  return Object.fromEntries(
    entries.map(([fips, row]) => [
      fips,
      {
        ...row,
        meanRank: a(row),
        medianRank: b(row),
        peakRank: c(row),
        shift: a(row) - b(row),
      },
    ]),
  ) as Record<string, Row>;
}
export function metricValue(spec: StudySpec, row: Row) {
  return spec.metric === "peak" ? row[`peak${spec.peak}`] : row[spec.metric];
}
export function formatted(spec: StudySpec, row: Row) {
  const v = metricValue(spec, row);
  return spec.metric === "shift"
    ? signed(v)
    : v.toFixed(2) + (spec.metric === "peak" ? "%" : " µg/m³");
}
export function rankLabel(spec: StudySpec, row: Row) {
  if (spec.metric === "shift")
    return "#" + fmt(row.meanRank) + " → #" + fmt(row.medianRank);
  return "#" + fmt(row[`${spec.metric}Rank`]);
}

// Hold the originally selected peak dates fixed throughout this sensitivity check.
export function reducedMean(
  mean: number,
  sharePercent: number,
  reductionPercent: number,
) {
  return mean * (1 - (sharePercent * reductionPercent) / 10000);
}
