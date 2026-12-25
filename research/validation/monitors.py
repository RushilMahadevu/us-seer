"""Rebuild the Nevada monitor comparison. Standard library, Python 3.10+."""
import argparse
from collections import Counter, defaultdict
import csv
from datetime import date, timedelta
import hashlib
import io
import json
import math
from pathlib import Path
from statistics import fmean
from urllib.parse import urlencode
from urllib.request import urlopen
import zipfile

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "public" / "validation"
YEARS = range(2018, 2023)
COUNTIES = {"32031": "Washoe", "32003": "Clark"}
AQS = "https://aqs.epa.gov/aqsweb/airdata/daily_88101_{}.zip"
CDC = "https://data.cdc.gov/resource/53mz-4zqd.json?" + urlencode({
    "$where": "year IN ('2018','2019','2020','2021','2022') AND statefips = '32' AND countyfips IN ('31','3','031','003')",
    "$limit": 4000,
})
MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()


def source(name, url):
    cache = HERE / ".cache" / name
    if not cache.exists():
        cache.parent.mkdir(exist_ok=True)
        with urlopen(url, timeout=150) as response:
            raw = response.read()
        cache.write_bytes(raw)
    return cache.read_bytes()


def calendar(year):
    first = date(year, 1, 1)
    return [first + timedelta(days=i) for i in range((date(year + 1, 1, 1) - first).days)]


def models(rows):
    """Read either CDC JSON records or locally provisioned CSV records."""
    data = defaultdict(dict)
    for r in rows:
        if r["statefips"] != "32":
            continue
        fips = "32" + r["countyfips"].zfill(3)
        year = int(r["year"])
        if fips not in COUNTIES or year not in YEARS:
            continue
        raw = r["date"]
        day = date(int(raw[5:]), MONTHS.index(raw[2:5]) + 1, int(raw[:2]))
        series = data[year, fips]
        value = float(r["pm25_mean_pred"])
        if day.year != year or day in series or not math.isfinite(value) or value < 0:
            raise ValueError(f"Invalid or duplicate modeled value on {day} in {fips}")
        series[day] = value
    for year in YEARS:
        for fips in COUNTIES:
            if set(data[year, fips]) != set(calendar(year)):
                raise ValueError(f"Missing CDC dates for {fips} in {year}")
    return data


def filter_reason(row):
    if row["Parameter Code"] != "88101" or row["Units of Measure"] != "Micrograms/cubic meter (LC)":
        raise ValueError("Unexpected EPA parameter or units")
    if row["Sample Duration"] != "1 HOUR":
        return "otherDuration"
    if row["Method Code"] in {"236", "238"}:
        return "supersededMethod"
    if row["Event Type"] not in {"None", "Included", "No Events", "Events Included"}:
        return "eventFilter"
    hours = int(row["Observation Count"])
    pct = float(row["Observation Percent"])
    if not (0 <= hours <= 24 and 0 <= pct <= 100):
        raise ValueError("Invalid daily coverage")
    if hours < 18 or pct < 75:
        return "incompleteDay"
    return None


def sites_for_year(rows, year):
    counts = Counter()
    names, values = {}, defaultdict(dict)
    for r in rows:
        fips = r["State Code"] + r["County Code"]
        if fips not in COUNTIES:
            continue
        site = (fips, r["Site Num"])
        names[site] = r["Local Site Name"]
        reason = filter_reason(r)
        if reason:
            counts[reason] += 1
            continue
        day = date.fromisoformat(r["Date Local"])
        value = float(r["Arithmetic Mean"])
        if day.year != year or not math.isfinite(value):
            raise ValueError(f"Invalid EPA observation for {site} {day}")
        poc = r["POC"]
        instruments = values[site, day]
        if poc in instruments:
            if instruments[poc] != value:
                raise ValueError(f"Conflicting EPA values on {day} at {site}, POC {poc}")
            counts["duplicate"] += 1
        else:
            instruments[poc] = value
            counts["usedInstrumentDays"] += 1
    series = {site: {} for site in names}
    for (site, day), observations in values.items():
        series[site][day] = fmean(observations.values())
    return names, series, dict(counts)


def coverage(days, year):
    """At least three quarters of calendar days in *each* quarter."""
    def quarters(dates):
        return Counter((d.month - 1) // 3 for d in dates)
    total, present = quarters(calendar(year)), quarters(days)
    return [present[q] for q in range(4)], all(4 * present[q] >= 3 * total[q] for q in range(4))


def peaks(series):
    return set(sorted(series, key=lambda day: (-series[day], day))[:10])


def compare(model, observed):
    matched = {d: model[d] for d in observed}
    diffs = [matched[d] - obs for d, obs in observed.items()]
    if len(diffs) < 10:
        raise ValueError("Insufficient matched days")
    return dict(days=len(diffs), modelMean=round(fmean(matched.values()), 6),
                observedMean=round(fmean(observed.values()), 6),
                bias=round(fmean(diffs), 6), mae=round(fmean(map(abs, diffs)), 6),
                peakOverlap=len(peaks(matched) & peaks(observed)), peakCount=10)


def chart(year, county, model, observed, stats):
    """Use the same scale for both curves, with gaps on unpaired dates."""
    days = calendar(year)
    high = max(max(model[d], observed[d]) for d in observed)
    low = min(min(model[d], observed[d]) for d in observed)
    step = max(1, math.ceil(high / 20) * 5)
    floor = min(0, math.floor(low / step) * step)
    def x(day):
        return 72 + (day - days[0]).days * 864 / (len(days) - 1)
    def y(value):
        return 340 - (value - floor) * 226 / (step * 4 - floor)
    def curve(vals):
        points, pen = [], "M"
        for day in days:
            if day in observed:
                points.append(f"{pen}{x(day):.1f} {y(vals[day]):.1f}")
                pen = "L"
            else:
                pen = "M"
        return " ".join(points)
    title = f"{county} County, Nevada · {year}"
    desc = (f'{stats["days"]} matched dates. Modeled county mean minus monitor average '
            f'{stats["bias"]:+.2f} µg/m³. The two series share {stats["peakOverlap"]} of 10 peak dates.')
    svg = [f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 976 468" role="img" aria-labelledby="title desc">
<title id="title">{title}</title><desc id="desc">{desc}</desc>
<rect width="976" height="468" fill="#f8fafc"/>
<g font-family="system-ui, sans-serif" fill="#12253d" font-size="16">
<text x="32" y="40" font-size="25" font-weight="650">{title}</text>
<text x="32" y="78">Daily PM₂.₅ (µg/m³)</text>
<path d="M400 72h32" stroke="#007772" stroke-width="4"/><text x="442" y="78">Modeled county mean</text>
<path d="M671 72h32" stroke="#b64b19" stroke-width="4"/><text x="713" y="78">Monitor average</text>''']
    for tick in range(floor, 4 * step + 1, step):
        svg.append(f'<path d="M72 {y(tick):.1f}h864" stroke="#d6dee7"/><text x="60" y="{y(tick)+5:.1f}" text-anchor="end">{tick}</text>')
    for i, label in enumerate(MONTHS):
        svg.append(f'<text x="{x(date(year, i+1, 1)):.1f}" y="369">{label.title()}</text>')
    for line, color in [(observed, "#b64b19"), (model, "#007772")]:
        svg.append(f'<path d="{curve(line)}" fill="none" stroke="{color}" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1"/>')
    svg.append(f'''<text x="32" y="407" font-size="17" font-weight="600">{stats["days"]} paired days · {stats["sites"]} sites · MAE {stats["mae"]:.2f} µg/m³ · {stats["peakOverlap"]}/10 shared peak dates</text>
<text x="32" y="439" font-size="15">CDC Tracking / EPA Downscaler and EPA AirData 88101 · Site coverage varies. Model inputs may overlap.</text>
</g></svg>''')
    return "\n".join(svg) + "\n"


def csv_text(rows):
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=list(dict.fromkeys(k for row in rows for k in row)), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return buffer.getvalue()


def outputs(data):
    rows, paired, sites, sources, files = [], [], [], [], {}
    for year in YEARS:
        url = AQS.format(year)
        raw = source(url.split("/")[-1], url)
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            with archive.open(f"daily_88101_{year}.csv") as input_file:
                reader = csv.DictReader(io.TextIOWrapper(input_file, encoding="latin1"))
                names, series, audit = sites_for_year(reader, year)
        sources.append(dict(year=year, url=url, sha256=hashlib.sha256(raw).hexdigest(), audit=audit))
        for fips, county in COUNTIES.items():
            model = data[year, fips]
            by_day = defaultdict(list)
            nsites = 0
            for site in sorted(k for k in series if k[0] == fips):
                values = series[site]
                counts, eligible = coverage(values, year)
                stats = compare(model, values) if eligible else dict(days=len(values))
                sites.append(dict(year=year, fips=fips, site=site[1], name=names[site],
                                  eligible=eligible, q1=counts[0], q2=counts[1], q3=counts[2], q4=counts[3],
                                  **stats))
                if eligible:
                    nsites += 1
                    for day, value in values.items():
                        by_day[day].append(value)
            obs = {day: fmean(by_day[day]) for day in sorted(by_day)}
            file = f"{fips}-{year}.svg"
            stats = dict(year=year, fips=fips, county=county, sites=nsites, **compare(model, obs),
                         figure=f"/validation/{file}")
            files[file] = chart(year, county, model, obs, stats)
            rows.append(stats)
            model_top, obs_top = peaks({d: model[d] for d in obs}), peaks(obs)
            daily = [[d.isoformat(), model[d], obs[d], len(by_day[d]), d in model_top, d in obs_top]
                     for d in obs]
            files[f"{fips}-{year}.json"] = json.dumps(daily, separators=(",", ":")) + "\n"
            for d, value in obs.items():
                paired.append(dict(fips=fips, date=d.isoformat(), sites=len(by_day[d]), modelMean=model[d],
                                   observedMean=value, modelPeak=d in model_top, observedPeak=d in obs_top))
    release = dict(version="nv-monitor-v1", units="µg/m³", rows=rows, epa=sources, cdc=CDC)
    files["monitors.json"] = json.dumps(release, ensure_ascii=False, indent=2) + "\n"
    files["paired-days.csv"] = csv_text(paired)
    files["sites.csv"] = csv_text(sites)
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-csv", type=Path, help="Verify the full local CSV subset against CDC")
    parser.add_argument("--write", action="store_true", help="Regenerate release files instead of comparing")
    args = parser.parse_args()
    data = models(json.loads(source("nevada.json", CDC)))
    if args.model_csv:
        with args.model_csv.open(newline="") as src:
            local = models(csv.DictReader(src))
        if data != local:
            raise ValueError("CDC and local modeled values disagree")
        data = local
    files = outputs(data)
    if args.write:
        OUT.mkdir(exist_ok=True, parents=True)
        for name, text in files.items():
            (OUT / name).write_bytes(text.encode())
    else:
        changes = [n for n, text in files.items() if (OUT / n).read_bytes() != text.encode()]
        if changes:
            raise ValueError(f"Source or derived files differ from release: {changes}")
    print("Nevada monitor comparison complete,", len(files), "files", "written" if args.write else "verified")


if __name__ == "__main__":
    main()
