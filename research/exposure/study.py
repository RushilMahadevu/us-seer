"""Methods frozen in PROTOCOL-2026-12-25.md. All analysis uses the standard library."""
from array import array
import csv
from collections import defaultdict
from datetime import date, timedelta
from hashlib import sha256
import json
import math
from pathlib import Path
from statistics import median

YEARS = tuple(range(2018, 2023))
FIELDS = {"county": "pm25_mean_pred", "population": "pm25_pop_pred"}
HEADER = ["year", "date", "statefips", "countyfips", "pm25_max_pred", "pm25_med_pred", *FIELDS.values()]
PEAKS = (5, 10, 20)
ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "public/study"
MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()


def digest(path):
    h = sha256()
    with path.open("rb") as src:
        for block in iter(lambda: src.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def calendar(year):
    first = date(year, 1, 1)
    days = (date(year + 1, 1, 1) - first).days
    stamps = (first + timedelta(days=i) for i in range(days))
    return {f"{d.day:02}{MONTHS[d.month-1]}{year}": i for i, d in enumerate(stamps)}


def fips_code(state, county):
    if not (state.isascii() and state.isdecimal() and 1 <= len(state) <= 2 and int(state)
            and county.isascii() and county.isdecimal() and 1 <= len(county) <= 3 and int(county)):
        raise ValueError(f"Invalid source FIPS components {state!r} {county!r}")
    return state.zfill(2) + county.zfill(3)


def read_source(path, years=YEARS):
    """Index by calendar day. Keep missing data separate from legitimate zeros."""
    dates = {str(y): calendar(y) for y in years}
    groups, seen = {}, defaultdict(int)
    with path.open(newline="", encoding="utf-8-sig") as src:
        reader = csv.reader(src)
        if next(reader, None) != HEADER:
            raise ValueError("Source schema changed")
        for yr, day, state, county, _, _, x, p in reader:
            fips = fips_code(state, county)
            if yr not in dates or day not in dates[yr]:
                raise ValueError(f"Invalid date on row {reader.line_num}")
            i = dates[yr][day]
            key = (int(yr), fips)
            if seen[key] & (1 << i):
                raise ValueError(f"Duplicate county-day {fips} {day}")
            seen[key] |= 1 << i
            if key not in groups:
                groups[key] = {w: array("d", [math.nan]) * len(dates[yr]) for w in FIELDS}
            for weight, val in (("county", x), ("population", p)):
                if val == "":
                    continue
                v = float(val)
                if not math.isfinite(v) or v < 0:
                    raise ValueError(f"Invalid {weight} prediction for {fips} {day}")
                groups[key][weight][i] = v
    return groups, {key: mask.bit_count() for key, mask in seen.items()}


def complete(values, year):
    expected = (date(year + 1, 1, 1) - date(year, 1, 1)).days
    return len(values) == expected and all(math.isfinite(x) and x >= 0 for x in values)


def summary(values):
    if len(values) < max(PEAKS):
        raise ValueError("Need at least twenty days for peak shares")
    ordered = sorted(values)
    total = math.fsum(ordered)
    return {
        "mean": total / len(values),
        "median": median(ordered),
        **{f"peak{k}": 100 * math.fsum(ordered[-k:]) / total if total else None for k in PEAKS},
    }


def summarize(groups, years=YEARS):
    tables, coverage = {}, {}
    for w in FIELDS:
        tables[w] = {y: {} for y in years}
        for (year, fips), series in groups.items():
            if complete(series[w], year):
                tables[w][year][fips] = summary(series[w])
        fixed = set.intersection(*(set(t) for t in tables[w].values()))
        for table in tables[w].values():
            for fips, row in table.items():
                row["full"] = fips in fixed
        coverage[w] = {"fixed": len(fixed), "annual": {y: len(t) for y, t in tables[w].items()}}
    return tables, coverage


def ranks(table, field, average=False):
    """Descending competition ranks, or midranks when computing Spearman's rho."""
    order = sorted(table, key=lambda f: table[f][field], reverse=True)
    out = {}
    start = 0
    while start < len(order):
        end = start + 1
        while end < len(order) and table[order[end]][field] == table[order[start]][field]:
            end += 1
        rank = (start + 1 + end) / 2 if average else start + 1
        for fips in order[start:end]:
            out[fips] = rank
        start = end
    return out


def spearman(table):
    x, y = (ranks(table, k, average=True) for k in ("mean", "median"))
    m = (len(table) + 1) / 2
    denom = math.sqrt(sum((v - m) ** 2 for v in x.values()) * sum((v - m) ** 2 for v in y.values()))
    return sum((x[f] - m) * (y[f] - m) for f in table) / denom if denom else None


def compare(year, table, cutoff):
    if not table or not 0 < cutoff <= 100:
        raise ValueError("Empty cohort or invalid percentage")
    boundary = math.ceil(len(table) * cutoff / 100)
    x, y = (ranks(table, k) for k in ("mean", "median"))
    top_x = {f for f, r in x.items() if r <= boundary}
    top_y = {f for f, r in y.items() if r <= boundary}
    shifts = [abs(x[f] - y[f]) for f in table]
    gaps = [abs(s["mean"] - s["median"]) for s in table.values()]
    return {
        "year": year, "n": len(table), "meanGroup": len(top_x), "medianGroup": len(top_y),
        "outside": len(top_x - top_y), "pct": 100 * len(top_x - top_y) / len(top_x),
        "spearman": spearman(table), "medianAbsShift": median(shifts),
        "maxAbsShift": max(shifts), "medianAbsGap": median(gaps),
    }


def select(table, cohort):
    return {f: row for f, row in table.items() if row["full"] or cohort == "annual"}


def sensitivities(tables):
    analyses = []
    for w, periods in tables.items():
        for cohort in ("fixed", "annual"):
            for cutoff in (5, 10, 20):
                years = [compare(y, select(t, cohort), cutoff) for y, t in periods.items()]
                analyses.append({"weight": w, "cohort": cohort, "cutoff": cutoff, "years": years,
                                 "average": math.fsum(row["pct"] for row in years) / len(years)})
    return analyses


def geography(codes, data=ROOT / "public/data"):
    names = {f: obj["County_Name"] for f, obj in json.loads((data / "county_data.json").read_text()).items()}
    polygons = json.loads((data / "counties-10m.json").read_text())["objects"]["counties"]["geometries"]
    geo = {str(p["id"]).zfill(5): p["properties"]["name"] for p in polygons}
    display = {}
    for f in sorted(codes):
        if f in names:
            display[f] = names[f]
        elif f.startswith("09") and f in geo:
            display[f] = f"{geo[f]} County, Connecticut"
        else:
            display[f] = f"Source county {f}"
    return display, names, geo
