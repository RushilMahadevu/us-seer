"""Fetch only requested CDC statistical data. No API credentials required."""
import argparse
import csv
import io
import json
import math
from pathlib import Path
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from study import FIELDS, HEADER, PUBLIC, YEARS, calendar, digest, fips_code

URL = "https://data.cdc.gov/resource/53mz-4zqd.csv"


def fetch(where, limit, offset=0):
    query = {"$select": ",".join(HEADER), "$where": where, "$limit": limit,
             "$order": "statefips,countyfips,date", "$offset": offset}
    for attempt in range(4):
        try:
            with urlopen(URL + "?" + urlencode(query), timeout=120) as response:
                reader = csv.reader(io.StringIO(response.read().decode("utf-8-sig")))
                if next(reader, None) != HEADER:
                    raise ValueError("Unexpected source schema")
                return list(reader)
        except (URLError, TimeoutError) as exc:
            if attempt == 3 or (isinstance(exc, HTTPError) and exc.code < 500 and exc.code != 429):
                raise
            time.sleep(3 ** (attempt + 1))


def verify_nevada():
    rows = fetch("year='2020' AND statefips='32' AND countyfips IN ('31','3','031','003')", 1000)
    days = calendar(2020)
    pair = {f: json.loads((PUBLIC / f"daily/{f}.json").read_text())["2020"] for f in ("32031", "32003")}
    seen = set()
    for year, day, state, county, _, _, x, p in rows:
        f = fips_code(state, county)
        if year != "2020" or day not in days or f not in pair or (f, day) in seen:
            raise ValueError(f"Unexpected county-day {f} {day}")
        seen.add((f, day))
        for w, value in zip(FIELDS, (x, p)):
            if not math.isclose(float(value), pair[f][w][days[day]], abs_tol=1e-10, rel_tol=1e-10):
                raise ValueError(f"Source changed for {f} {day} {w}")
    if len(seen) != 2 * len(days):
        raise ValueError("Incomplete CDC response for Nevada")
    print(f"Verified {len(seen)} county-days × two daily fields against CDC, Washoe and Clark 2020.")


def verify_coverage():
    group = "year,statefips,countyfips"
    query = {"$select": group + ",count(*) as days,count(pm25_mean_pred) as means,count(pm25_pop_pred) as weighted"
                        + ",avg(pm25_mean_pred) as county,avg(pm25_pop_pred) as population",
             "$where": "year in ('2018','2019','2020','2021','2022')", "$group": group, "$limit": 50000}
    with urlopen(URL.replace(".csv", ".json") + "?" + urlencode(query), timeout=120) as response:
        rows = json.load(response)
    actual = {(r["year"], fips_code(r["statefips"], r["countyfips"])):
              (r["days"], r["means"], r["weighted"]) for r in rows}
    with (PUBLIC / "inclusion.csv").open(newline="") as source:
        expected = {(r["year"], r["fips"]):
                    (r["sourceRows"], r["countyValidDays"], r["populationValidDays"])
                    for r in csv.DictReader(source) if int(r["sourceRows"])}
    if len(actual) != len(rows) or actual != expected:
        raise ValueError("County-year coverage changed or duplicate source codes encountered.")
    estimates = {(r["year"], fips_code(r["statefips"], r["countyfips"]), w): float(r[w])
                 for r in rows for w in FIELDS if w in r}
    with (PUBLIC / "county-years.csv").open(newline="") as source:
        reference = {(r["year"], r["fips"], r["weight"]): float(r["mean"])
                     for r in csv.DictReader(source)}
    if estimates.keys() != reference.keys():
        raise ValueError("Different set of annual estimates.")
    differences = [abs(estimates[k] - v) for k, v in reference.items()]
    if not all(math.isfinite(d) and d <= 1e-10 for d in differences):
        raise ValueError("Annual means differ from CDC.")
    print(f"CDC row and nonmissing field counts matched all {len(rows):,} observed county-years.")
    print(f"{len(reference):,} annual means matched, largest absolute difference {max(differences):.3g} µg/m³.")


def download(path):
    # Source CSV row order and quoting can change. The builder compares canonical series.
    pending = path.with_suffix(path.suffix + ".part")
    if path.exists():
        raise FileExistsError(f"Choose a new filename. {path} exists.")
    with pending.open("x", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle, quoting=csv.QUOTE_ALL, lineterminator="\n")
        writer.writerow(HEADER)
        for year in YEARS:
            count = 0
            while True:
                rows = fetch(f"year='{year}'", 50000, count)
                if not rows:
                    break
                writer.writerows(rows)
                count += len(rows)
                print(f"{year} · {count:,} rows", flush=True)
                if len(rows) < 50000:
                    break
    pending.rename(path)
    print(f"{digest(path)}  {path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group(required=True)
    options.add_argument("--nevada", action="store_true", help="Compare 732 county-days to this release.")
    options.add_argument("--coverage", action="store_true", help="Compare county-year coverage and annual means against CDC.")
    options.add_argument("--download", type=Path, metavar="CSV", help="Retrieve all 2018–2022 source rows.")
    args = parser.parse_args()
    if args.nevada:
        verify_nevada()
    elif args.coverage:
        verify_coverage()
    else:
        download(args.download)
