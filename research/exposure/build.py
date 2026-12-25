"""Regenerate study artifacts from CDC daily predictions. See README.md for commands."""
import argparse
import csv
import json
import math
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory

from study import (FIELDS, YEARS, PUBLIC, ROOT, digest, geography, ranks, read_source, select,
                   sensitivities, summarize)

HERE = Path(__file__).resolve().parent
PROTOCOL = HERE / "PROTOCOL-2026-12-25.md"
SOURCE = {
    "title": "Daily County-Level PM2.5 Concentrations 2001–2022",
    "url": "https://data.cdc.gov/d/53mz-4zqd",
    "agency": "CDC National Environmental Public Health Tracking Network · EPA Downscaler",
    "accessed": "2026-12-25",
    "rowsUpdatedAt": "2026-04-14T13:28:47Z",
    "sha256": "7dfecddf026d7e2ede68e303172a921a424cc14a36ff02c7d97584a489aae103",
    "rows": 5620774,
    "dailyManifestSha256": "957622813de63ba472c33a50919b62965c8e93867379a811c98698633b89fd07",
    "query": "year in ('2018','2019','2020','2021','2022')",
    "fields": FIELDS,
    "units": "µg/m³",
    "geography": "County FIPS supplied on each prediction, without boundary remapping",
    "interpretation": "Statistical analysis by US-SEER, independent of CDC and EPA.",
}


def write_json(path, obj, pretty=False):
    path.parent.mkdir(exist_ok=True, parents=True)
    text = json.dumps(obj, sort_keys=True, ensure_ascii=False, allow_nan=False,
                      indent=2 if pretty else None, separators=None if pretty else (",", ":"))
    path.write_text(text + "\n", encoding="utf-8", newline="\n")


def write_csv(path, rows):
    iterator = iter(rows)
    first = next(iterator)
    with path.open("w", encoding="utf-8", newline="") as handle:
        out = csv.DictWriter(handle, fieldnames=list(first), lineterminator="\n")
        out.writeheader()
        out.writerow(first)
        out.writerows(iterator)


def county_years(tables):
    for w, periods in tables.items():
        for year, table in periods.items():
            order = {
                cohort + metric.title() + "Rank": ranks(select(table, cohort), metric)
                for cohort in ("fixed", "annual") for metric in ("mean", "median")
            }
            for f, metrics in sorted(table.items()):
                yield {"fips": f, "year": year, "weight": w, **metrics,
                       **{key: lookup.get(f) for key, lookup in order.items()}}


def inclusion(groups, counts, tables, names, geo):
    for f in sorted(set(names) | set(geo) | {f for _, f in groups}):
        for y in YEARS:
            row = {"fips": f, "year": y, "nameTable": f in names, "polygon": f in geo,
                   "sourceRows": counts.get((y, f), 0)}
            for w in FIELDS:
                values = groups.get((y, f), {}).get(w, [])
                row[w + "ValidDays"] = sum(math.isfinite(x) for x in values)
                if not values:
                    status = "absent"
                elif f not in tables[w][y]:
                    status = "incomplete"
                else:
                    status = "fixed" if tables[w][y][f]["full"] else "annual_only"
                row[w + "Status"] = status
            yield row


def write_parquet(rows, dest):
    import pyarrow as pa
    import pyarrow.parquet as pq
    # One partition per year, with both daily weighting definitions represented.
    for year in YEARS:
        batch = pa.Table.from_pylist([{k: v for k, v in r.items() if k != "year"}
                                     for r in rows if r["year"] == year])
        folder = dest / f"year={year}"
        folder.mkdir(parents=True, exist_ok=True)
        pq.write_table(batch, folder / "summary.parquet", compression="zstd")


def generate(input_path, out, parquet=False, figures=False):
    print("Checking source file and county-day uniqueness…", flush=True)
    raw_hash = digest(input_path)
    groups, counts = read_source(input_path)
    if sum(counts.values()) != SOURCE["rows"]:
        raise ValueError("Source row count changed. Review as a new version.")
    tables, coverage = summarize(groups)
    codes = {f for _, f in groups}
    display, names, geo = geography(codes)
    complete_codes = {f for f, r in tables["county"][2018].items() if r["full"]}
    coverage.update({
        "withoutPolygon": sorted(codes - geo.keys()),
        "withoutName": sorted(codes - names.keys()),
        "partial": sorted(codes - complete_codes),
        "missingPopulation": sorted({f for y, f in groups if f not in tables["population"][y]}),
        "missingPopulationDays": sum(sum(math.isnan(v) for v in s["population"]) for s in groups.values()),
        "polygonOnly": sorted(geo.keys() - codes),
        "nameOnly": sorted(names.keys() - codes),
    })
    print("Building county series, annual summaries and study results…", flush=True)
    out.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(PROTOCOL, out / "protocol.md")
    shutil.copyfile(HERE / "DICTIONARY.md", out / "dictionary.md")
    manuscript = (HERE / "MANUSCRIPT.md").read_text(encoding="utf-8")
    (out / "methods.md").write_text(manuscript.replace("../../public/study/", "./"), encoding="utf-8", newline="\n")
    write_json(out / "names.json", display)
    for w, periods in tables.items():
        for year, table in periods.items():
            write_json(out / f"summary/{year}-{w}.json", table)
    annual_rows = list(county_years(tables))
    write_csv(out / "county-years.csv", annual_rows)
    write_csv(out / "inclusion.csv", inclusion(groups, counts, tables, names, geo))
    analyses = sensitivities(tables)
    primary = next(a for a in analyses if (a["weight"], a["cohort"], a["cutoff"]) == ("county", "fixed", 10))
    write_csv(out / "results.csv", ({"weight": s["weight"], "cohort": s["cohort"], "cutoff": s["cutoff"],
                                     **row, "average": s["average"]} for s in analyses for row in s["years"]))
    with (out / "daily.sha256").open("w", newline="\n") as sums:
        for f in sorted(codes):
            rows = {year: {w: list(groups[year, f][w]) if f in tables[w][year] else []
                           for w in FIELDS} for year in YEARS if (year, f) in groups}
            path = out / f"daily/{f}.json"
            write_json(path, rows)
            sums.write(f"{digest(path)}  daily/{f}.json\n")
    # Accept a differently sorted/quoted CDC export only when the analytic series are identical.
    canonical = digest(out / "daily.sha256")
    if canonical != SOURCE["dailyManifestSha256"]:
        raise ValueError("Source predictions differ from the frozen release. Review as a new version.")
    if raw_hash != SOURCE["sha256"]:
        print(f"CDC export has equivalent daily series. Raw file SHA-256 {raw_hash}")
    paths = ["protocol.md", "methods.md", "dictionary.md", "names.json", "daily.sha256", "county-years.csv", "inclusion.csv", "results.csv",
             *(f"summary/{y}-{w}.json" for y in YEARS for w in FIELDS)]
    release = {
        "version": "pm25-v1", "years": YEARS, "source": {**SOURCE, "dailyManifestSha256": canonical},
        "coverage": coverage, "primary": primary, "sensitivities": analyses,
        "checksums": {file: digest(out / file) for file in sorted(paths)},
    }
    write_json(out / "release.json", release, True)
    if parquet:
        write_parquet(annual_rows, out / "parquet")
    if figures:
        from figures import plot_all
        plot_all(out)
    paths.append("release.json")
    for folder in ("figures", "parquet"):
        paths.extend(str(p.relative_to(out)) for p in (out / folder).rglob("*") if p.is_file())
    with (out / "checksums.sha256").open("w", newline="\n") as sums:
        for name in sorted(paths):
            sums.write(f"{digest(out / name)}  {name}\n")
    print(json.dumps(primary, indent=2))
    print(f"Daily checksum {canonical}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path, nargs="?", default=ROOT / "data_pipeline/data/epa_pm2.5.csv")
    parser.add_argument("--out", type=Path, default=PUBLIC)
    parser.add_argument("--parquet", action="store_true", help="Include Parquet mirror (requires pyarrow).")
    parser.add_argument("--figures", action="store_true", help="Include figures (requires matplotlib).")
    options = parser.parse_args()
    options.out.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=options.out.parent) as temp:
        staging = Path(temp)
        generate(options.csv, staging, options.parquet, options.figures)
        # All validation must succeed before any published files are touched.
        shutil.copytree(staging, options.out, dirs_exist_ok=True)
    print(f"Study written to {options.out}")


if __name__ == "__main__":
    main()
