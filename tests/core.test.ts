import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
  rank,
  reducedMean,
  defaults,
  parse,
  pathFor,
  revised,
  type Summary,
  type StudySpec,
} from "../app/study/core";
import {
  makeDays,
  complete,
  peakDays,
  findPeers,
} from "../app/study/compareData";
function load(name: string) {
  return JSON.parse(readFileSync("public/study/" + name, "utf8"));
}
test("no unsupported releases, invalid pairs, dates or metrics", () => {
  for (const query of [
    "version=other",
    "year=2024",
    "a=abc",
    "a=32031&b=32031",
    "day=2020-02-30",
    "metric=constructor",
    "peak=6",
    "cohort=unknown",
    "weight=bad",
    "tolerance=NaN",
  ]) {
    assert.throws(() => parse(new URLSearchParams(query)), query);
  }
  const spec: StudySpec = {
    ...defaults,
    day: "2020-02-29",
    metric: "shift",
    peak: 20,
    weight: "population",
    cohort: "annual",
    tolerance: 1,
  };
  assert.deepEqual(
    parse(
      new URL(pathFor("compare", spec), "https://example.org").searchParams,
    ),
    spec,
  );
  assert.equal(revised(spec, { year: 2021 }).day, "2021-02-28");
  assert.equal(revised(spec, { a: "32003" }).b, "32031");
});
test("competition rank preserves ties and excludes incomplete coverage", () => {
  const row = {
    mean: 5,
    median: 4,
    peak5: 2,
    peak10: 4,
    peak20: 6,
    full: true,
  };
  const table = {
    a: row,
    b: row,
    c: { ...row, mean: 4, median: 6 },
    d: { ...row, full: false },
  };
  const fixed = rank(table, "fixed", 10);
  assert.deepEqual(
    Object.values(fixed).map((r) => r.meanRank),
    [1, 1, 3],
  );
  assert.equal(fixed.c.shift, 2);
  assert.equal(rank(table, "annual", 20).c.meanRank, 4);
  assert.equal(
    findPeers(fixed, { ...defaults, a: "a" }).filter(
      (x) => x.reason === "match",
    ).length,
    1,
  );
});
test("leap day, equal peaks and missing days", () => {
  const days = makeDays(2020);
  assert.equal(days[59].iso, "2020-02-29");
  assert.equal(makeDays(2019).length, 365);
  assert.equal(complete(Array(365).fill(0), days), false);
  assert.equal(complete([NaN, ...Array(365).fill(0)], days), false);
  assert.equal(complete(Array(366).fill(0), days), true);
  assert.deepEqual([...peakDays([1, 3, 3, 3, 1], 2)], [1, 2]);
});
test("all 60 national comparisons match the Python release", () => {
  const release = load("release.json");
  for (const run of release.sensitivities) {
    for (const y of run.years) {
      const table: Record<string, Summary> = load(
        "summary/" + y.year + "-" + run.weight + ".json",
      );
      const rows = Object.values(rank(table, run.cohort, 10));
      const k = Math.ceil((run.cutoff * rows.length) / 100);
      assert.equal(rows.length, y.n);
      assert.equal(rows.filter((r) => r.meanRank <= k).length, y.meanGroup);
      assert.equal(
        rows.filter((r) => r.meanRank <= k && r.medianRank > k).length,
        y.outside,
      );
    }
  }
});
test("context fields retain the published denominators and suppression", () => {
  const data = JSON.parse(readFileSync("public/data/county_data.json", "utf8"));
  for (const [code, uninsured, school, poverty] of [
    ["01001", 7.36, 9.6, 11.37],
    ["32031", 10, 11.5, 10.88],
    ["32003", 11.99, 13.55, 13.36],
  ] as const) {
    assert.deepEqual(
      [data[code].pctUninsured, data[code].pctNoHS, data[code].pctPoverty],
      [uninsured, school, poverty],
    );
  }
  assert.equal(data["02013"].mortalityStatus, "suppressed");
  assert.equal(data["02013"].mortalityRate, null);
  assert.deepEqual(data["32031"].mortalityCI, [47.45, 53.12]);
  assert.equal(data["32031"].mdRate, data["32003"].mdRate);
});

test("unmodified estimates are identical, and only the fixed peak share changes", () => {
  assert.equal(reducedMean(10, 25, 0), 10);
  assert.equal(reducedMean(10, 25, 100), 7.5);
  assert.equal(reducedMean(10, 25, 20), 9.5);
  assert.throws(() => parse(new URLSearchParams("reduction=-1")));
});
