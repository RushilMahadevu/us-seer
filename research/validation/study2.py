"""Study 2. No network. Default-deny unverified outcomes. See public/validation/study2-protocol.md."""
import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
from hashlib import sha256
import json
import math
from pathlib import Path
from statistics import fmean
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
EXPOSURE = ROOT / "public/study/county-years.csv"
STATES = {
    "Northeast": "09 23 25 33 34 36 42 44 50",
    "Midwest": "17 18 19 20 26 27 29 31 38 39 46 55",
    "South": "01 05 10 11 12 13 21 22 24 28 37 40 45 47 48 51 54",
    "West": "02 04 06 08 15 16 30 32 35 41 49 53 56",
}
REGION = {s: region for region, group in STATES.items() for s in group.split()}
HEADER = ("fips,status,age_adjusted_rate,lower95,upper95,smoking_pct,poverty_pct,"
          "rucc,latitude,longitude").split(",")
EXCLUSIONS = ("suppressed", "unreliable", "missing", "geography", "covariates")
MODELS = {"baseline": 3, "mean": 4, "meanPlusPeaks": 5}
PENALTIES = (0.01, 0.1, 1.0, 10.0, 100.0)
MIN_GROUP = 10


def exposures():
    """Consume the reviewed Study 1 release, independent of health inputs."""
    release = json.loads((EXPOSURE.parent / "release.json").read_text())
    if (release["version"] != "pm25-v1" or
            sha256(EXPOSURE.read_bytes()).hexdigest() != release["checksums"][EXPOSURE.name]):
        raise ValueError("Study 1 release mismatch")
    groups = defaultdict(dict)
    with EXPOSURE.open(newline="") as stream:
        for item in csv.DictReader(stream):
            if item["weight"] != "county" or item["full"] != "True":
                continue
            fips, year = item["fips"], int(item["year"])
            mean, peak = float(item["mean"]), float(item["peak10"])
            if (year in groups[fips] or not 0 < mean < math.inf or not 0 <= peak <= 100
                    or fips[:2] not in REGION):
                raise ValueError("Duplicate, unsupported or invalid exposure")
            groups[fips][year] = mean, peak
    if len(groups) != 3059 or any(set(x) != set(range(2018, 2023)) for x in groups.values()):
        raise ValueError("The fixed cohort has changed")
    return {code: (math.fsum(v[0] * (366 if y == 2020 else 365) for y, v in table.items()) / 1826,
                   fmean(v[1] for v in table.values())) for code, table in groups.items()}


def review_input(metadata, raw, codes):
    template = json.loads((HERE / "review-template.json").read_text())
    for key in ("protocol", "period", "outcome", "measure", "standard", "population"):
        if metadata.get(key) != template[key]:
            raise ValueError(f"Review gate failed for {key}")
    if metadata.get("verified_for_local_analysis") is not True:
        raise ValueError("Manual review is required for local analysis")
    if metadata.get("county_file_sha256") != sha256(raw).hexdigest():
        raise ValueError("Review does not match this county file")
    if date.fromisoformat(metadata["reviewed_on"]) > date.today():
        raise ValueError("Invalid review date")
    for key in template["source_records"]:
        description = metadata["source_records"].get(key)
        if not isinstance(description, str) or not description.strip():
            raise ValueError(f"Missing source record for {key}")
    checks = set(metadata["spot_checked_fips"])
    if len(checks) < 3 or not checks <= codes:
        raise ValueError("At least three distinct source comparisons are required")


def cohort(rows, features):
    """One audit row per county, with mutually exclusive exclusion status."""
    sample, exclusions = [], Counter()
    seen, kept = set(), set()
    for row in rows:
        code, status = row["fips"], row["status"]
        if set(row) != set(HEADER) or None in row.values():
            raise ValueError("Unexpected county columns or missing cells")
        if code in seen or code not in features:
            raise ValueError("Duplicate county or unsupported geography")
        seen.add(code)
        if status in EXCLUSIONS:
            if any(row[key] for key in HEADER[2:5]):
                raise ValueError("Exclude withheld or ineligible outcomes before analysis")
            exclusions[status] += 1
            continue
        if status != "eligible":
            raise ValueError("Unknown eligibility status")
        rate, lo, hi, smoke, poverty, rucc, lat, lon = (float(row[k]) for k in HEADER[2:])
        if not (0 <= lo <= rate <= hi < math.inf and hi > lo and rate > 0):
            raise ValueError("Invalid age-adjusted rate or interval")
        if not (0 <= smoke <= 100 and 0 <= poverty <= 100 and rucc in range(1, 10)
                and -90 <= lat <= 90 and -180 <= lon <= 180):
            raise ValueError("Invalid predictor or coordinates")
        kept.add(code)
        sample.append((code, (smoke, poverty, float(rucc >= 4), *features[code]),
                       rate, (lat, lon), hi - lo <= rate))
    if seen != set(features):
        raise ValueError("Every fixed-cohort county needs an eligibility row")

    def describe(group):
        return {"count": len(group), "regions": dict(Counter(REGION[c[:2]] for c in sorted(group))),
                "meanPM25": fmean(features[c][0] for c in group) if group else None,
                "peakShare": fmean(features[c][1] for c in group) if group else None}
    return sorted(sample), {"excludedReasons": dict(exclusions), "included": describe(kept),
                            "excluded": describe(seen - kept)}


def synthetic():
    """Small invented fixtures. No linkage to real counties, exposures or outcomes."""
    import random
    rng = random.Random(139)
    rows, features = [], {}
    for prefix, lat, lon in [("36", 43, -75), ("17", 40, -89), ("48", 31, -99), ("32", 39, -117)]:
        for i in range(24):
            code = f"{prefix}{900 + i}"
            features[code] = (rng.uniform(3, 11), rng.uniform(4, 25))
            rate = rng.uniform(30, 55)
            width = rate * (0.6 if i % 5 == 0 else 0.2)
            values = [code, "eligible", rate, rate - width, rate + width,
                      rng.uniform(5, 32), rng.uniform(4, 30), 1 + i % 9,
                      lat + rng.uniform(-2, 2), lon + rng.uniform(-2, 2)]
            rows.append(dict(zip(HEADER, map(str, values), strict=True)))
    return rows, features


def fit_predict(x, y, train, test, penalty):
    """Center and scale on training counties only. Intercept stays unpenalized."""
    import numpy as np
    sub = x[train]
    mean, sd = sub.mean(axis=0), sub.std(axis=0)
    sd[sd == 0] = 1
    z = (sub - mean) / sd
    intercept = y[train].mean()
    coef = np.linalg.solve(z.T @ z + penalty * np.eye(z.shape[1]), z.T @ (y[train] - intercept))
    return intercept + ((x[test] - mean) / sd) @ coef


def distances(coords):
    """Great-circle kilometers from a unit-sphere dot product."""
    import numpy as np
    lat, lon = np.radians(coords).T
    vec = np.column_stack((np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)))
    result = vec @ vec.T
    np.clip(result, -1, 1, out=result)
    np.arccos(result, out=result)
    result *= 6371
    np.fill_diagonal(result, np.inf)
    return result


class InsufficientSupport(ValueError):
    pass


def splits(labels, allowed, distance, buffer):
    """Build folds before fitting. A buffer may only remove training counties."""
    import numpy as np
    groups = np.unique(labels[allowed])
    if len(groups) < 3:
        raise InsufficientSupport("Too few geographic groups")
    for group in groups:
        test = allowed[labels[allowed] == group]
        train = allowed[labels[allowed] != group]
        if buffer:
            train = train[distance[np.ix_(train, test)].min(axis=1) > buffer]
        if len(test) < MIN_GROUP or any((labels[train] == g).sum() < MIN_GROUP for g in groups if g != group):
            raise InsufficientSupport("Fewer than ten counties in a required fold")
        yield str(group), train, test


def score(y, pred, mask):
    import numpy as np
    count = int(mask.sum())
    if not count:
        return {"n": 0}
    result = {key: float(np.abs(y[mask] - value[mask]).mean()) for key, value in pred.items()}
    return {"n": count, "mae": result, "pairedChange": result["meanPlusPeaks"] - result["mean"]}


def evaluate(sample, shuffle=False, buffer=0):
    """Nested leave-one-region-out validation and diagnostics on identical test rows."""
    import numpy as np
    codes, features, rates, coords, _ = zip(*sample)
    x, y = np.array(features), np.array(rates)
    labels = np.array([REGION[c[:2]] for c in codes])
    if len(np.unique(labels)) != 4:
        raise InsufficientSupport("A region is missing")
    if shuffle:
        order = sorted(range(len(codes)), key=lambda i: sha256(("v1-" + codes[i]).encode()).digest())
        labels[order] = np.sort(labels)
    dist = distances(coords)
    predicted = {name: np.full(len(y), np.nan) for name in MODELS}
    outer = list(splits(labels, np.arange(len(y)), dist, buffer))
    folds = {}
    for group, training, held in outer:
        inner = list(splits(labels, training, dist, buffer))
        penalties = {}
        for name, size in MODELS.items():
            mat = x[:, :size]
            def loss(penalty):
                return sum(np.abs(y[val] - fit_predict(mat, y, sub, val, penalty)).sum()
                           for _, sub, val in inner)
            best = min(PENALTIES, key=loss)
            predicted[name][held] = fit_predict(mat, y, training, held, best)
            penalties[name] = best
        label = f"random{len(folds)+1}" if shuffle else group
        folds[label] = {**score(y, predicted, labels == group), "trainN": len(training), "penalties": penalties}
    if any(not np.isfinite(p).all() for p in predicted.values()):
        raise ValueError("Missing or invalid held-out prediction")
    neighbors = np.argsort(dist, axis=1, kind="stable")[:, :8]
    residuals = {name: y - values for name, values in predicted.items()}
    def moran(r):
        z = r - r.mean()
        return float(z @ z[neighbors].mean(axis=1) / (z @ z)) if z @ z > 0 else None
    return {"folds": folds, "all": score(y, predicted, np.ones(len(y), dtype=bool)),
            "metro": score(y, predicted, x[:, 2] == 0), "nonmetro": score(y, predicted, x[:, 2] == 1),
            "moransI": {name: moran(res) for name, res in residuals.items()}}, residuals


def residual_plot(sample, residuals, synthetic_only):
    """Private centroid diagnostic with one common symmetric scale and no identifiers."""
    title = "SYNTHETIC TEST" if synthetic_only else "PRIVATE · Study 2"
    scale = max(max(abs(residuals[m])) for m in ("mean", "meanPlusPeaks")) or 1
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1140 350">',
             '<rect width="1140" height="350" fill="white"/>',
             f'<text x="20" y="24">{title} · Observed minus predicted per 100,000 · Blue below zero, red above · Range ±{scale:.1f}</text>']
    for i, (name, label) in enumerate([("mean", "Mean PM₂.₅"), ("meanPlusPeaks", "Mean plus peak share")]):
        offset = 20 + i * 570
        parts.append(f'<text x="{offset}" y="56">{label}</text>')
        for record, diff in zip(sample, residuals[name], strict=True):
            lat, lon = record[3]
            x, y = offset + (lon + 126) * 8.6, 74 + (50 - lat) * 10
            color = "#b6270b" if diff > 0 else "#135aab"
            parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.6" fill="{color}" opacity="{abs(diff)/scale:.3f}"/>')
    return "".join(parts) + "</svg>\n"


def run(sample, audit, synthetic_only):
    if not sample:
        raise InsufficientSupport("No eligible counties")
    primary, residuals = evaluate(sample)
    report = {"protocol": "respiratory-v1", "syntheticOnly": synthetic_only,
              "audit": audit, "regionHoldout": primary}
    for key, subset, kwargs in [("random", sample, {"shuffle": True}), ("buffer100km", sample, {"buffer": 100}),
                                ("narrowerInterval", [r for r in sample if r[4]], {})]:
        try:
            if not subset:
                raise InsufficientSupport("No eligible counties")
            report[key] = evaluate(subset, **kwargs)[0]
        except InsufficientSupport as error:
            report[key] = {"unavailable": str(error)}
    return report, residual_plot(sample, residuals, synthetic_only)


def private_path(path):
    if path.resolve().is_relative_to(ROOT):
        raise ValueError("Keep health inputs and outputs outside the project directory")
    return path.resolve()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--synthetic", action="store_true", help="Run invented software fixtures only")
    parser.add_argument("--counties", type=Path)
    parser.add_argument("--review", type=Path)
    parser.add_argument("--output", type=Path, help="New private directory outside the repository")
    args = parser.parse_args()
    if args.synthetic:
        if args.counties or args.review:
            parser.error("Synthetic mode never reads supplied inputs")
        sample, audit = cohort(*synthetic())
    else:
        if not (args.counties and args.review and args.output):
            parser.error("Blocked: reviewed age-adjusted outcomes, review record and private output required")
        raw = private_path(args.counties).read_bytes()
        meta = json.loads(private_path(args.review).read_text())
        features = exposures()
        review_input(meta, raw, set(features))
        reader = csv.DictReader(raw.decode("utf-8-sig").splitlines())
        if reader.fieldnames != HEADER:
            raise ValueError("Reviewed input must follow the age-adjusted county schema")
        sample, audit = cohort(reader, features)
    report, plot = run(sample, audit, args.synthetic)
    if args.output:
        out = private_path(args.output)
        out.mkdir(mode=0o700, parents=True, exist_ok=False)
        if not args.synthetic:
            report["countyInputSha256"] = meta["county_file_sha256"]
            report["exposureSha256"] = sha256(EXPOSURE.read_bytes()).hexdigest()
        (out / "report.json").write_text(json.dumps(report, allow_nan=False, indent=2) + "\n")
        (out / "residuals.svg").write_text(plot, encoding="utf-8")
    kind = "SYNTHETIC TEST ONLY" if args.synthetic else "Private analysis"
    print(f"{kind} · {len(sample)} counties · four holdouts complete")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, OSError, TypeError, ImportError) as exc:
        sys.exit(f"Study 2 stopped: {exc}")
