# US-SEER measurement and prediction checks

Two independent tasks live here. The **Nevada monitor comparison** has released results. **Study 2** has a protocol, eligibility checks and a synthetic software test. It has **no empirical health results**.

## Reproduce the monitor comparison

Run from the repository root with Python 3.10 or later. No API keys or third-party packages are required.

```sh
python3 research/validation/monitors.py
```

The first run fetches [EPA daily summaries](https://aqs.epa.gov/aqsweb/airdata/download_files.html) for parameter 88101 and [CDC Tracking / EPA Downscaler](https://data.cdc.gov/d/53mz-4zqd) daily predictions. It caches about 40 MB under the ignored `.cache` directory beside the script. The default command regenerates all 23 derived artifacts in memory and checks them against the release, including EPA archive SHA-256 values. Reuse the cache for offline verification or move it aside to check for source revisions. A revised federal file can fail verification even if values for Nevada stay unchanged. Investigate changes and version any revised analysis before regenerating files with `--write`.

To compare all 3,652 modeled values with a separately supplied Study 1 CSV before rebuilding, run

```sh
python3 research/validation/monitors.py --model-csv data_pipeline/data/epa_pm2.5.csv
```

The [protocol](MONITOR-PROTOCOL.md) records prior exploration. The [methods note](../../public/validation/methods.md) reports all ten county-years and explains point-versus-area comparisons. The [release file](../../public/validation/monitors.json) contains the exact CDC query, EPA URLs, input checksums and filtering counts. The 3,650 matched county-days exclude two missing dates in Clark in 2019. Individual county-year JSON files are arrays of rows with the fields below, ordered by date.

| Index | Value |
| --- | --- |
| 0 | Calendar date in YYYY-MM-DD |
| 1 | Modeled county mean, µg/m³ |
| 2 | Equal-weight average of reporting sites, µg/m³ |
| 3 | Count of reporting eligible sites |
| 4 | Date among modeled top ten on matched dates |
| 5 | Date among monitor top ten on matched dates |

The [standalone download](../../public/validation/reproduce.zip) contains the protocol, script, methods note, derived files and checksums. Rebuild it after regenerating the analysis with `python3 research/validation/bundle.py`. Its file list excludes raw inputs and all health data.

## Run the test suite

Use an isolated Python 3.12+ environment for NumPy. The offline tests consume the published Study 1 data but no raw federal files. Four prediction tests are skipped if NumPy is absent.

```sh
python3 -m pip install -r research/validation/requirements.txt
python3 -m unittest discover -s research/validation -v
python3 research/validation/study2.py --synthetic
```

The last command generates 96 invented records in memory, independent of real counties, covariates, exposures and outcomes. It exercises nested geographic validation and three sensitivity checks. It does not report a scientific result. To inspect a labeled synthetic report and residual figure, add `--output` with a new directory outside the repository.

## Study 2 input contract

Read [the dated protocol](../../public/validation/study2-protocol.md) first. The legacy crude-rate extract is ineligible. Never substitute it or the earlier simulated panel. Use only data already authorized and independently reviewed for the intended analysis. A reviewer must check the original source, definitions, terms, geography and spot comparisons. A script can verify the recorded assertions and checksums but cannot certify that the reviewer did this.

The script requires a private CSV in exactly this column order, using five-character FIPS and one row for every fixed-cohort code in the county-mean series.

```csv
fips,status,age_adjusted_rate,lower95,upper95,smoking_pct,poverty_pct,rucc,latitude,longitude
```

- Allowed status values are `eligible`, `suppressed`, `unreliable`, `missing`, `geography`, and `covariates`. Assign one primary exclusion reason in the source review. Keep excluded rows for the audit and leave their three mortality fields blank. Use no individual records.
- Eligible rates and interval endpoints are pooled 2018–2022, per 100,000. Percentages are 0–100. RUCC is an integer 1–9. Coordinates use decimal degrees, latitude then longitude, on consistent county geography. Columns outside this schema are rejected.
- Store a copy of [the review template](review-template.json) outside the repository. Fill in the UTF-8 CSV's SHA-256, review date (YYYY-MM-DD), written source records and at least three distinct spot-checked FIPS. Each record should identify the source, vintage, release date, measurement and review decision. The review flag records completed independent verification of permitted local analysis.
- Keep inputs, local results and review records private. The script refuses paths within this repository and does not create downloads, transfer data or upload results. An existing output directory is never reused.

Once those prerequisites hold, the command takes the following form, using paths to independently reviewed local files.

```sh
python3 research/validation/study2.py \
  --counties "$PRIVATE_STUDY_DIR/counties.csv" \
  --review "$PRIVATE_STUDY_DIR/review.json" \
  --output "$PRIVATE_STUDY_DIR/run-01"
```

The private report contains inclusion counts, exclusions, paired county MAE changes, fold sizes, selected penalties and residual diagnostics. Inspect the accompanying point maps locally. They are simple longitude–latitude views of the contiguous US, with opacity proportional to absolute residual. A separate disclosure review would be required for any release. Synthetic mode can never ingest user-provided outcomes.
