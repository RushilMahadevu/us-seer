# US-SEER Study 1 data dictionary

**pm25-v1 · December 25, 2026**

## Keys and units

Keep `fips` as a five-character string, including leading zeros. `year` is a calendar year from 2018 to 2022. Concentrations are in µg/m³. Peak shares, group cutoffs and disagreement rates are in percentage units, so a value of 10 means 10%. Rankings start at 1 for the highest concentration.

`weight` selects the daily source field. `county` uses `pm25_mean_pred`. `population` uses `pm25_pop_pred`. The latter weights the predicted concentration within each county. All counties have equal weight in each ranking.

## County and year files

- `daily/{fips}.json` maps each available year to county and population arrays in calendar order. Index 0 means January 1. An absent year means no source records. An empty array means incomplete coverage for that field. The compact archive includes only 32031, 32003 and 06039.
- `summary/{year}-{weight}.json` contains one row per complete series keyed by FIPS. `mean` is the arithmetic mean across days. `median` is the median across the same days. `peak5`, `peak10` and `peak20` divide the sum of that many highest daily values by the annual sum, then multiply by 100. A zero sum yields null. `full` is true when that weighting has complete records for all five years.
- `county-years.csv` adds identifiers and four rank columns to each summary. `fixedMeanRank` and `fixedMedianRank` use the same complete counties in every year and are blank for other counties. `annualMeanRank` and `annualMedianRank` use the complete counties in the year shown. The map shows mean rank minus median rank. A positive value means the county moved closer to rank 1 when ranked by median. The partitioned `parquet/year=YYYY/summary.parquet` mirror encodes year in the directory.
- `names.json` maps source FIPS to labels. Current county names come from the application name table. Eight Connecticut names use the historic polygons. Names never determine inclusion.

## Coverage

`inclusion.csv` contains one row per year for the union of source, name-table and polygon codes. `nameTable` and `polygon` record original identifier matches. `sourceRows` counts unique dated source rows. `countyValidDays` and `populationValidDays` count nonmissing daily predictions. Each corresponding status is one of the following.

| Status | Meaning |
|---|---|
| fixed | Eligible for both fixed and annual cohorts |
| annual_only | Eligible in this year but missing at least one complete year |
| incomplete | Rows exist but the field lacks a full calendar of values |
| absent | No source rows for this code and year |

No health records enter this analysis. A true zero is retained. Missing and absent series receive no rank. Maps and name tables use their own geography vintages. A code mismatch is documented without transferring values between regions.

## National results

`results.csv` contains five yearly rows for each of 12 specifications. `cohort` is fixed or annual. `cutoff` is 5, 10 or 20. `n` counts eligible counties. `meanGroup` and `medianGroup` count counties in each highest group with ties included. `outside` counts members of the mean group outside the median group. `pct` is 100 × outside / meanGroup. `average` repeats the equally weighted mean of the five annual percentages.

`spearman` is the correlation between midranks. `medianAbsShift` and `maxAbsShift` are the median and maximum absolute changes in descending competition ranks across all eligible counties. `medianAbsGap` is the median within-county absolute difference between mean and median, in µg/m³. These full-cohort diagnostics are independent of the cutoff.

## Provenance and use

`release.json` records the raw input SHA-256, CDC row revision, geography coverage, primary comparison and every sensitivity analysis. `checksums.sha256` covers published study files and `daily.sha256` covers each county series. The compact archive includes the complete daily checksum list.

Centers for Disease Control and Prevention. National Environmental Public Health Tracking Network. [Daily County-Level PM₂.₅ Concentrations 2001–2022](https://data.cdc.gov/d/53mz-4zqd). EPA Downscaler. Accessed December 25, 2026. The [CDC catalog metadata](https://data.cdc.gov/api/views/53mz-4zqd.json) describes the source fields and use requirements. Statistical reporting and analysis only. Do not attempt identification. Credit CDC and the original source. This independent analysis expresses no position on behalf of CDC or EPA.
