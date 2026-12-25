# Nevada · How closely do modeled and measured PM₂.₅ agree?

Exploratory comparison **nv-monitor-v1** · Washoe and Clark counties · 2018–2022 · Sources accessed December 25, 2026.

## What the comparison shows

In 2020, the ten highest dates in the county model and the monitor average shared nine dates in Washoe and eight dates in Clark. Coverage reached 366 days in each county. The modeled mean exceeded the monitor mean by 0.06 µg/m³ in Washoe and 1.00 µg/m³ in Clark. The sign changed in Washoe in 2021. Results depend on which sites report and where monitors are placed.

| County & year | Eligible sites | Days paired | Model mean | Monitor mean | Model − monitor | Mean absolute difference | Shared peak dates |
|---|---:|---:|---:|---:|---:|---:|---:|
| Washoe 2018 | 3 | 365 | 7.59 | 7.64 | −0.05 | 0.59 | 10/10 |
| Clark 2018 | 7 | 365 | 7.08 | 6.27 | +0.81 | 0.91 | 10/10 |
| Washoe 2019 | 4 | 365 | 4.92 | 4.68 | +0.24 | 0.56 | 7/10 |
| Clark 2019 | 7 | 363 | 6.09 | 5.19 | +0.90 | 0.92 | 8/10 |
| Washoe 2020 | 4 | 366 | 9.89 | 9.82 | +0.06 | 0.72 | 9/10 |
| Clark 2020 | 9 | 366 | 7.74 | 6.74 | +1.00 | 1.07 | 8/10 |
| Washoe 2021 | 4 | 365 | 11.05 | 11.76 | −0.72 | 1.10 | 9/10 |
| Clark 2021 | 11 | 365 | 6.30 | 6.08 | +0.23 | 0.37 | 9/10 |
| Washoe 2022 | 3 | 365 | 7.40 | 8.15 | −0.75 | 1.15 | 9/10 |
| Clark 2022 | 14 | 365 | 6.18 | 5.42 | +0.76 | 0.78 | 10/10 |

All concentrations and differences are in µg/m³. Differences are computed before rounding. Clark's 2019 model mean here covers only the 363 matched dates.

## Read these limits first

Point monitors sample particular locations. A county prediction covers a broader area. A site average changes when a monitor goes offline. Eligible sites can also change between years. EPA's [Downscaler](https://www.epa.gov/hesc/rsig-related-downloadable-data-files) incorporates monitor data. We could not establish which site-days were used for training. Treat this as a descriptive comparison with possible data overlap. It cannot establish performance on independent observations, personal exposure, the cause of a peak or a health effect.

## Method

1. **Model.** Use daily county means (`pm25_mean_pred`) for FIPS 32031 and 32003 from the [CDC National Environmental Public Health Tracking Network, EPA Downscaler](https://data.cdc.gov/d/53mz-4zqd). Verify one finite, nonnegative value on every calendar date, including February 29, 2020. We checked all 3,652 source values against the local Study 1 input. This comparison does not use population weighting.
2. **Monitor.** Read the daily 88101 files from [EPA AirData](https://aqs.epa.gov/aqsweb/airdata/download_files.html). Use the daily arithmetic mean in micrograms per cubic meter at local conditions for hourly instruments (`1 HOUR`). Require at least 18 observations and 75% observation coverage on that local date. Keep event-inclusive and no-event records. Keep finite negative values as reported. Omit 24-hour samples and duplicate block summaries. See [field definitions](https://aqs.epa.gov/aqsweb/airdata/FileFormats.html).
3. **Corrections and duplicates.** Exclude superseded methods 236 and 238 under the [EPA T640 advisory](https://aqs.epa.gov/aqsweb/airdata/Data_Advisory_PM25_88101_Pregen_Files.pdf). Retain corrected methods. Identify instruments by state, county, site and parameter occurrence code (POC). Collapse duplicate equal daily values per instrument. Stop on disagreements. Average eligible instruments at a site with equal weights.
4. **Completeness.** Require a valid site value on at least 75% of all calendar dates in **each quarter** of a site-year. This study rule favors regularly sampled sites. It is not an EPA regulatory designation. For each date average the reporting eligible sites equally. Pair on published calendar date with AQS Date Local. Do not interpolate missing days.
5. **Comparison.** Give every paired day equal weight. Compute the signed mean of model minus monitor differences and the mean of their absolute values (MAE). On the paired dates rank each series separately, taking exactly ten highest values and breaking ties by earlier date. Count dates in both sets. Repeat for each eligible site individually using that site's available dates.

## Files and reproducibility

- [Daily pairs](paired-days.csv) include FIPS, local date, reporting site count, both means and peak flags. [Site audit](sites.csv) lists every candidate site-year, quarterly valid-day counts, eligibility, paired statistics where eligible and site number within county. Preserve leading zeros.
- [Release data](monitors.json) include county summaries, figure paths, the CDC query, EPA archive checksums and row counts by first exclusion reason. `usedInstrumentDays` counts deduplicated instrument days before quarterly eligibility.
- Run `python3 research/validation/monitors.py` from the US-SEER repository to fetch these federal sources and verify the release. The script uses the Python standard library. A revised source may produce a mismatch. Review changed inputs before publishing another version.

Analysis and interpretation by US-SEER, independent of CDC and EPA.
