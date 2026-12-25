// The archive is self-contained. This independent calculation deliberately
// uses Python's standard library instead of the browser's ranking code.
export const REPRODUCE = String.raw`"""US-SEER county comparison verifier, Python 3.10+."""
import argparse
import csv
from datetime import date, timedelta
import hashlib
import json
import math
from pathlib import Path
import re
from statistics import median
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent


def check(ok, message):
    if not ok:
        raise ValueError(message)


def text(name):
    return (ROOT / name).read_text(encoding="utf-8")


def records(name):
    with (ROOT / name).open(newline="", encoding="utf-8") as stream:
        return list(csv.DictReader(stream))


def close(x, y, message):
    check(math.isclose(float(x), float(y), abs_tol=1e-10, rel_tol=1e-10), message)


def check_live(fid, dates, series, field):
    """Query today's source only if the user passes --live."""
    state, county = fid[:2], fid[2:]
    year = dates[0].year
    where = (f"year = '{year}' AND statefips IN ('{state}','{int(state)}')"
             f" AND countyfips IN ('{county}','{int(county)}')")
    url = "https://data.cdc.gov/resource/53mz-4zqd.json?" + urlencode({"$where": where, "$limit": 500})
    with urlopen(url, timeout=60) as response:
        result = json.load(response)
    months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()
    lookup = {row["date"]: row for row in result}
    check(len(result) == len(lookup) == len(dates), "Changed source coverage")
    for d, value in zip(dates, series):
        row = lookup[f"{d.day:02}{months[d.month-1]}{year}"]
        check(row["statefips"].zfill(2) + row["countyfips"].zfill(3) == fid, "Wrong live county")
        close(row[field], value, f"Live source differs for {fid} on {d}")
    print(fid, "live daily estimates match")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Also check daily data against the CDC API")
    args = parser.parse_args()
    for entry in text("SHA256SUMS").splitlines():
        checksum, name = entry.split("  ", 1)
        check(Path(name).name == name, "Invalid manifest path")
        check(hashlib.sha256((ROOT / name).read_bytes()).hexdigest() == checksum, "Changed file " + name)

    spec = json.loads(text("study.json"))
    release = json.loads(text("release.json"))
    check(spec["version"] == release["version"], "Wrong release")
    year, k = spec["year"], spec["peak"]
    pair = [spec["a"], spec["b"]]
    start = date(year, 1, 1)
    dates = [start + timedelta(days=i) for i in range((date(year+1, 1, 1)-start).days)]
    days = records("daily.csv")
    check(len(days) == 2 * len(dates), "Wrong number of daily values")
    comparisons = records("comparison.csv")
    check([r["fips"] for r in comparisons] == pair, "Wrong pair")
    columns = ["mean", "median", "peak_pct"]

    # National ranks and matching are reproduced from the cohort summaries.
    allowed = {"fixed"} if spec["cohort"] == "fixed" else {"fixed", "annual_only"}
    cohort = {r["fips"] for r in records("inclusion.csv") if int(r["year"]) == year
              and r[spec["weight"]+"Status"] in allowed}
    peers = records("peers.csv")
    lookup = {row["fips"]: row for row in peers}
    check(set(lookup) == cohort and len(lookup) == len(peers), "Cohort mismatch")
    anchor = lookup[pair[0]]
    order = []
    matches = 0
    for row in peers:
        fips = row["fips"]
        gap = abs(float(row["mean"]) - float(anchor["mean"]))
        share = abs(float(row["peak_pct"]) - float(anchor["peak_pct"]))
        close(gap, row["mean_gap"], "Mean gap differs")
        close(share, row["share_gap"], "Peak gap differs")
        decision = "reference" if fips == pair[0] else "match" if gap <= spec["tolerance"] else "outside tolerance"
        check(decision == row["decision"], "Eligibility mismatch " + fips)
        matches += decision == "match"
        order.append((-share, fips))
    check(order == sorted(order), "Unexpected order of peers")
    print(len(cohort), "eligible counties,", matches, "matches")

    cells = []
    for row in comparisons:
        fid = row["fips"]
        selected = [r for r in days if r["fips"] == fid]
        check([r["date"] for r in selected] == [d.isoformat() for d in dates], "Missing, duplicate or unsorted date")
        series = [float(r["pm25"]) for r in selected]
        check(all(math.isfinite(v) and v >= 0 for v in series), "Invalid estimate")
        total = math.fsum(series)
        check(total > 0, "Undefined peak share")
        peaks = sorted(range(len(series)), key=lambda i: (-series[i], i))[:k]
        share = 100 * math.fsum(series[i] for i in peaks) / total
        stats = [total / len(series), median(series), share]
        scenario = math.fsum(v * (1-spec["reduction"]/100) if i in peaks else v for i,v in enumerate(series))/len(series)
        close(scenario, row["revised_mean"], "Peak-day sensitivity differs")
        for key, stat, rank_key in zip(columns, stats, ["mean_rank", "median_rank", "peak_rank"]):
            close(row[key], stat, "Summary mismatch " + key)
            close(lookup[fid][key], stat, "Peer mismatch " + key)
            rank = 1 + sum(float(p[key]) > float(row[key]) for p in peers)
            check(rank == int(row[rank_key]), "Rank mismatch " + key)
        check(int(row["mean_rank"]) - int(row["median_rank"]) == int(row["shift"]), "Wrong shift")
        check(int(row["n"]) == len(cohort), "Wrong cohort size")
        print(fid, row["name"], "mean %.5f, median %.5f, peak share %.5f%%" % tuple(stats))
        for i, value in enumerate(series):
            check(int(selected[i]["top_day"]) == int(i in peaks), "Peak flag mismatch")
            color = spec["colors"][sum(value >= threshold for threshold in spec["buckets"]) - 1]
            outline = ' stroke="#15283d" stroke-width="2"' if dates[i].isoformat() == spec["day"] else ""
            cell = f'<rect width="14" height="16" rx="2" fill="{color}"{outline}/>'
            if i in peaks:
                cell += '<circle cx="7" cy="8" r="3" fill="#142e38" stroke="white"/>'
            cells.append(cell)
        if args.live:
            check_live(fid, dates, series, spec["weightsField"])
    layout = text("layout.svg.in")
    rebuilt = re.sub(r"%%(\d+)%%", lambda match: cells[int(match.group(1))], layout).encode("utf-8")
    check(rebuilt == (ROOT / "figure.svg").read_bytes(), "The figure does not match")
    (ROOT / "rebuilt.svg").write_bytes(rebuilt)
    print("All checks passed. rebuilt.svg matches figure.svg byte for byte.")


if __name__ == "__main__":
    main()
`;
