import type { StudyProps } from "./core";

type Spec = StudyProps["spec"];
type Rows = StudyProps["rows"];

export const DAY = 86_400_000;
export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
export const BUCKETS = [0, 5, 10, 15, 25, 50];
export const COLORS = [
  "#d6efeb",
  "#8bcec6",
  "#379790",
  "#165d65",
  "#f5ae4a",
  "#c0502c",
];

export function color(value: number) {
  return COLORS[BUCKETS.filter((min) => min <= value).length - 1];
}

export function makeDays(year: number) {
  const start = Date.UTC(year, 0, 1);
  const count = (Date.UTC(year + 1, 0, 1) - start) / DAY;
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start + index * DAY);
    return {
      index,
      iso: date.toISOString().slice(0, 10),
      month: date.getUTCMonth(),
      day: date.getUTCDate(),
      label: MONTHS[date.getUTCMonth()] + " " + date.getUTCDate(),
    };
  });
}

export type Days = ReturnType<typeof makeDays>;

export function complete(series: number[], days: Days) {
  return (
    series.length === days.length &&
    days.every(
      ({ index }) => Number.isFinite(series[index]) && series[index] >= 0,
    )
  );
}

export function peakDays(series: number[], k: number) {
  return new Set(
    series
      .map((_, index) => index)
      .sort((a, b) => series[b] - series[a] || a - b)
      .slice(0, k),
  );
}

// Keep the eligibility decisions for the entire cohort in the download.
export function findPeers(rows: Rows, spec: Spec) {
  const center = rows[spec.a];
  if (!center) return [];
  const key = `peak${spec.peak}` as const;
  return Object.entries(rows)
    .map(([fips, row]) => {
      const distance = Math.abs(row.mean - center.mean);
      const gap = Math.abs(row[key] - center[key]);
      const reason =
        fips === spec.a
          ? "reference"
          : distance > spec.tolerance
            ? "outside tolerance"
            : "match";
      return { fips, row, distance, gap, reason };
    })
    .sort((a, b) => b.gap - a.gap || a.fips.localeCompare(b.fips));
}
