"""Offline audit. Recompute pm25-v1 from the packaged county series with no third-party packages."""
import argparse
import csv
import json
import math
from pathlib import Path
from statistics import mean, median

from build import PROTOCOL, SOURCE
from study import PUBLIC, YEARS, FIELDS, PEAKS, complete, digest, sensitivities


def check(condition, message):
    if not condition:
        raise ValueError(message)


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def check_manifest(folder, manifest, only=None):
    entries = {}
    for line in (folder / manifest).read_text().splitlines():
        checksum, filename = line.split("  ", 1)
        path = (folder / filename).resolve()
        check(path.is_relative_to(folder.resolve()) and filename not in entries, f"Invalid {filename}")
        if only is None or filename in only:
            check(digest(path) == checksum, f"Changed artifact {filename}")
        entries[filename] = checksum
    return entries


def independent_summary(values):
    # Use statistics.mean and direct sums separately from study.summary's fsum implementation.
    total = sum(values)
    return {
        "mean": mean(values),
        "median": median(values),
        **{f"peak{k}": sum(sorted(values, reverse=True)[:k]) / total * 100 if total else None for k in PEAKS},
    }


def verify(folder, compact=False):
    release = load(folder / "release.json")
    check(release["source"] == SOURCE, "Source revision differs from pm25-v1")
    check(digest(folder / "daily.sha256") == SOURCE["dailyManifestSha256"], "Changed daily manifest")
    check(digest(folder / "protocol.md") == digest(PROTOCOL), "Protocol copy is stale")
    manifest = check_manifest(folder, "checksums.sha256")
    check(release["checksums"].items() <= manifest.items(), "Release manifest mismatch")
    names = load(folder / "names.json")
    sample = ("32031", "32003", "06039") if compact else names
    files = check_manifest(folder, "daily.sha256", {f"daily/{f}.json" for f in sample})
    check(set(files) == {f"daily/{f}.json" for f in names}, "County file list differs")
    tables = {w: {y: load(folder / f"summary/{y}-{w}.json") for y in YEARS} for w in FIELDS}
    count = 0
    for f in sample:
        data = load(folder / f"daily/{f}.json")
        for w in FIELDS:
            fixed = all(complete(data.get(str(y), {}).get(w, []), y) for y in YEARS)
            for year in YEARS:
                values = data.get(str(year), {}).get(w, [])
                row = tables[w][year].get(f)
                check((row is not None) == complete(values, year), f"Coverage mismatch {f} {year} {w}")
                if row is None:
                    continue
                count += 1
                check(row["full"] == fixed, f"Incorrect fixed cohort {f} {w}")
                for key, value in independent_summary(values).items():
                    actual = row[key]
                    check((actual is None and value is None) or math.isclose(
                        actual, value, rel_tol=1e-11, abs_tol=1e-11), f"Mismatch {f} {year} {w} {key}")
    total = sum(len(t) for wt in tables.values() for t in wt.values())
    check(compact or total == count, "Unexpected summary rows")
    check(sensitivities(tables) == release["sensitivities"], "Sensitivity estimates changed")
    # Derive the primary statistic independently from raw cut points rather than ranks.
    annual_pct = []
    for year, row in zip(YEARS, release["primary"]["years"], strict=True):
        table = {f: s for f, s in tables["county"][year].items() if s["full"]}
        top = []
        for key in ("mean", "median"):
            boundary = sorted([s[key] for s in table.values()], reverse=True)[math.ceil(len(table)/10)-1]
            top.append({f for f, s in table.items() if s[key] >= boundary})
        outside = len(top[0] - top[1])
        annual_pct.append(100 * outside / len(top[0]))
        check(row["year"] == year and row["outside"] == outside and row["meanGroup"] == len(top[0])
              and row["medianGroup"] == len(top[1]) and row["pct"] == annual_pct[-1], f"Mismatch {year}")
        print(f"{year}    {outside:3} / {len(top[0])}    {annual_pct[-1]:.2f}%")
    check(math.isclose(mean(annual_pct), release["primary"]["average"]), "Five-year result mismatch")
    with (folder / "county-years.csv").open(newline="") as handle:
        check(sum(1 for _ in csv.DictReader(handle)) == total, "County-year CSV length mismatch")
    print(f"Recomputed {count:,} summaries from daily values for {len(sample):,} source counties.")
    print(f"Recomputed all 12 specifications from {total:,} annual summaries.")
    print(f"Mean of the five annual percentages    {mean(annual_pct):.2f}%")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", nargs="?", type=Path, default=PUBLIC)
    parser.add_argument("--compact", action="store_true", help="Use the three daily examples in reproduce.zip")
    options = parser.parse_args()
    verify(options.folder, options.compact)
