// This entire module (including fflate and the offline verifier) is loaded on demand.
import { strToU8, zipSync } from "fflate";
import {
  BUCKETS,
  COLORS,
  MONTHS,
  color,
  findPeers,
  makeDays,
  peakDays,
  type Days,
} from "./compareData";
import { REPRODUCE } from "./studyReproduction";
import { reducedMean, type StudyProps } from "./core";

function xml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function csv(rows: (string | number | boolean)[][]) {
  return (
    rows
      .map((row) =>
        row
          .map((value) => {
            const text = String(value);
            return /[",\n\r]/.test(text)
              ? '"' + text.replaceAll('"', '""') + '"'
              : text;
          })
          .join(","),
      )
      .join("\r\n") + "\r\n"
  );
}

// Share static typography and cell layout with the offline script. The color
// and marker of every day are regenerated from the CSV during reproduction.
function figure(props: StudyProps, days: Days) {
  const { spec, names, dailyA, dailyB } = props;
  const { a, b, year, weight, peak, day } = spec;
  const parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 462" width="1200" height="462" role="img">',
    "<title>Modeled daily PM₂.₅ in " +
      xml(names[a] || a) +
      " and " +
      xml(names[b] || b) +
      ", " +
      year +
      "</title>",
    '<rect width="1200" height="462" fill="white"/>',
    '<g font-family="Arial, sans-serif" font-size="14" fill="#142e38">',
    `<text x="28" y="38" font-size="24" font-weight="bold">Daily modeled PM₂.₅ · ${year} · ${weight === "county" ? "County mean" : "Population-weighted"}</text>`,
    ...BUCKETS.map(
      (n, i) =>
        `<rect x="${28 + i * 66}" y="60" width="13" height="13" rx="2" fill="${COLORS[i]}"/><text x="${47 + i * 66}" y="72">${n}+</text>`,
    ),
    `<text x="435" y="72">µg/m³</text><text x="610" y="72">Dots mark each county’s ${peak} highest days. Outlines mark ${day}.</text>`,
  ];
  const cells: string[] = [];
  [dailyA, dailyB].forEach((values, i) => {
    const peaks = peakDays(values, peak);
    const fips = i === 0 ? a : b;
    parts.push(
      `<g transform="translate(${28 + 580 * i},115)">`,
      `<text font-size="19" font-weight="bold">${xml(names[fips] || fips)} · ${fips}</text>`,
      ...[1, 5, 10, 15, 20, 25, 30].map(
        (d) =>
          `<text x="${49 + 16 * (d - 1)}" y="26" text-anchor="middle">${d}</text>`,
      ),
      ...MONTHS.map((m, j) => `<text y="${46 + 18 * j}">${m}</text>`),
      ...days.map(({ index, month, day: d, iso }) => {
        const key = cells.length;
        cells.push(
          `<rect width="14" height="16" rx="2" fill="${color(values[index])}"${iso === day ? ' stroke="#15283d" stroke-width="2"' : ""}/>` +
            (peaks.has(index)
              ? '<circle cx="7" cy="8" r="3" fill="#142e38" stroke="white"/>'
              : ""),
        );
        return `<g transform="translate(${42 + 16 * (d - 1)},${34 + 18 * month})">%%${key}%%</g>`;
      }),
      "</g>",
    );
  });
  parts.push(
    '<text x="28" y="400">Modeled concentrations alone cannot establish the origin of peaks or personal exposure.</text>',
    `<text x="28" y="428" fill="#546374">US-SEER · ${xml(spec.version)} · CDC National Environmental Public Health Tracking Network / EPA Downscaler · 53mz-4zqd</text>`,
    "</g></svg>",
    "",
  );
  const template = parts.join("\n");
  return {
    template,
    svg: template.replace(/%%(\d+)%%/g, (_, i) => cells[Number(i)]),
  };
}

const README = `US-SEER · Reproduce your county comparison

Unzip the complete folder. From inside that folder run

    python3 reproduce.py

Requires Python 3.10+ with only the standard library. No network is used.
The script checks file digests, coverage, daily dates, highlighted peaks,
descriptive summaries, ranks and peer selection, then rebuilds figure.svg
as rebuilt.svg from daily.csv and the blank layout. Digest checks detect
file changes but do not independently authenticate the publisher.

To also check the pair against today's CDC source, run

    python3 reproduce.py --live

The live check sends county codes and the selected year to data.cdc.gov.
The service or source values may change after this release.

FILES AND DEFINITIONS

study.json contains the complete URL selection, display palette and release.
a and b are source county FIPS codes. Keep leading zeros when importing CSV.
day is a selected ISO date for inspection only. metric is the highlighted
summary. Neither changes the full calendar year used in the calculation.
weight selects daily county mean (pm25_mean_pred) or population-weighted
county prediction (pm25_pop_pred). One vote per county in both cases.
cohort is fixed for complete cases across 2018–22 or annual for this year.
reduction is the hypothetical percentage reduction applied to the original
top k days only. revised_mean is the resulting arithmetic mean in µg/m³.
Rankings and peer choices use the original estimates.
peak is the number of highlighted days. tolerance is the inclusive distance
from county a's annual mean, in µg/m³.

daily.csv has a prediction in µg/m³ per county and local calendar date.
top_day is 1 for the highest k values, with earliest dates winning ties.
comparison.csv has one row per selected county. Mean and median are across
days, in µg/m³. peak_pct = 100 × sum of highest k / annual sum. A zero
denominator gives no defined share. Rank 1 is the highest. Ties share a
rank. shift = mean_rank minus median_rank. n is the cohort size.
peers.csv contains the underlying summaries for all eligible counties
and the decision for every candidate. It lists the absolute mean gap in
µg/m³ and the absolute share gap in percentage points, sorted by descending
share gap and then ascending FIPS. Similar means establish no causal match.
inclusion.csv records source, geography and eligibility for every year.
nameTable and polygon indicate map joins, sourceRows and ValidDays are
counts, and Status distinguishes fixed, annual and excluded series.
release.json and protocol.md document source checksums and release methods.
See https://data.cdc.gov/d/53mz-4zqd for the CDC source.

These are descriptive modeled values. No clinical or regulatory thresholds
are implied. Interpretations are independent of CDC and EPA.
`;

async function digest(text: string) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

async function artifact(name: string) {
  const response = await fetch("/study/" + name);
  if (!response.ok) throw Error("Cannot load study file " + name);
  return response.text();
}

export async function studyZip(props: StudyProps, url: string) {
  const { spec, rows, names, dailyA, dailyB } = props;
  const [manifest, protocol, inclusion] = await Promise.all([
    artifact("release.json"),
    artifact("protocol.md"),
    artifact("inclusion.csv"),
  ]);
  const release = JSON.parse(manifest);
  if (
    release.version !== spec.version ||
    (await digest(protocol)) !== release.checksums["protocol.md"] ||
    (await digest(inclusion)) !== release.checksums["inclusion.csv"]
  ) {
    throw Error("Study files do not match the requested release");
  }

  const days = makeDays(spec.year);
  const { a, b, peak } = spec;
  const key = `peak${peak}` as const;
  const { template, svg } = figure(props, days);
  const n = Object.keys(rows).length;
  const files: Record<string, string> = {
    "README.txt": README,
    "study.json":
      JSON.stringify(
        {
          ...spec,
          url,
          method: "US-SEER comparison v1",
          archiveFormat: 1,
          weightsField:
            spec.weight === "county" ? "pm25_mean_pred" : "pm25_pop_pred",
          buckets: BUCKETS,
          colors: COLORS,
        },
        null,
        2,
      ) + "\n",
    "daily.csv": csv([
      ["fips", "date", "pm25", "top_day"],
      ...[dailyA, dailyB].flatMap((values, i) => {
        const peaks = peakDays(values, peak);
        return days.map(({ iso, index }) => [
          i === 0 ? a : b,
          iso,
          values[index],
          Number(peaks.has(index)),
        ]);
      }),
    ]),
    "comparison.csv": csv([
      [
        "fips",
        "name",
        "mean",
        "median",
        "peak_pct",
        "mean_rank",
        "median_rank",
        "peak_rank",
        "shift",
        "n",
        "revised_mean",
      ],
      ...[a, b].map((id) => {
        const row = rows[id];
        return [
          id,
          names[id] || id,
          row.mean,
          row.median,
          row[key],
          row.meanRank,
          row.medianRank,
          row.peakRank,
          row.shift,
          n,
          reducedMean(row.mean, row[key], spec.reduction),
        ];
      }),
    ]),
    "peers.csv": csv([
      [
        "fips",
        "name",
        "mean",
        "median",
        "peak_pct",
        "mean_gap",
        "share_gap",
        "decision",
      ],
      ...findPeers(rows, spec).map(({ fips, row, distance, gap, reason }) => [
        fips,
        names[fips] || fips,
        row.mean,
        row.median,
        row[key],
        distance,
        gap,
        reason,
      ]),
    ]),
    "figure.svg": svg,
    "layout.svg.in": template,
    "reproduce.py": REPRODUCE,
    "inclusion.csv": inclusion,
    "protocol.md": protocol,
    "release.json": manifest,
  };
  const keys = Object.keys(files).sort();
  files["SHA256SUMS"] =
    (
      await Promise.all(
        keys.map(async (name) => (await digest(files[name])) + "  " + name),
      )
    ).join("\n") + "\n";
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, value]) => [name, strToU8(value)]),
    ),
    {
      level: 6,
      mtime: new Date(2026, 11, 25),
    },
  );
}

export async function downloadStudy(props: StudyProps, url: string) {
  const data = await studyZip(props, url);
  const link = document.createElement("a");
  const { version, a, b, year, weight } = props.spec;
  link.href = URL.createObjectURL(
    new Blob([new Uint8Array(data)], { type: "application/zip" }),
  );
  link.download = `us-seer-${version}-${a}-${b}-${year}-${weight}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
