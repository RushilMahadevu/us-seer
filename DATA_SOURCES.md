# Data and methods

The [exposure dictionary](research/exposure/DICTIONARY.md), [dated protocol](research/exposure/PROTOCOL-2026-12-25.md), [source manifest](public/study/release.json) and [county-year audit](public/study/inclusion.csv) define the analysis. Separate tables document [context coverage](public/data/context-audit.json), [monitor eligibility](public/validation/sites.csv) and [measurement differences](public/validation/methods.md).

| Source | Use |
|---|---|
| [CDC National Environmental Public Health Tracking Network, EPA Downscaler](https://data.cdc.gov/d/53mz-4zqd) | Modeled daily PM₂.₅, county and population-weighted means within counties. 2018–22 subset. Accessed December 25, 2026. Statistical use only. Interpretations belong to US-SEER. |
| [EPA AirData](https://aqs.epa.gov/aqsweb/airdata/download_files.html) | Daily PM₂.₅ for parameter 88101 in two Nevada counties, 2018–22. Paired comparisons may share inputs with the model. |
| [CDC WONDER](https://wonder.cdc.gov/wonder/help/ucd-expanded.html) | CDC/NCHS National Vital Statistics System. Underlying cause of death, single race, 2018–24 release, accessed July 21, 2026. Pooled crude J40–J47 rate by residence for 2018–22. Preserve suppression, confidence intervals and unstable-rate flags. |
| [CDC PLACES 2024 county release](https://data.cdc.gov/d/fu4u-a9bh) | 2022 modeled crude adult prevalence of current asthma, COPD, smoking and 95% intervals. One estimate per measure per county. |
| [ACS 2018–22 five-year summary files](https://www2.census.gov/programs-surveys/acs/summary_file/2022/table-based-SF/data/5YRData/) | County names and demographics. [Definitions and refresh](data_pipeline/README.md). |
| [HRSA Area Health Resources](https://data.hrsa.gov/topics/health-workforce/ahrf) | 2022 all MDs per 100,000 statewide, repeated within state. |
| [USDA rural–urban continuum](https://www.ers.usda.gov/data-products/rural-urban-continuum-codes) | 2023 ordinal categories. |
| [US Atlas county geometry](https://github.com/topojson/us-atlas) | Bundled county topology and state boundaries. Display joins use exact five-character codes. City names are legacy search hints, excluded from calculations. |

Context geography includes 3,222 rows, 11 without a polygon. Twenty polygons lack matching context, including historic Connecticut codes. No values are transferred across changed boundaries. County ranking uses source codes independently of context. Missing population weights, lost county codes and geographic vintage affect generalization. Do not use the data to identify anyone. Consult provider-specific terms before further distribution. Original code has no blanket open-source license granted in this release. Dependency licenses remain with their respective authors.
