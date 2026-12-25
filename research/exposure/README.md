# Reproduce US-SEER Study 1

**What does an annual average hide?** The fixed-cohort estimate is 26.34%. See the [research note](MANUSCRIPT.md), [frozen protocol](PROTOCOL-2026-12-25.md), [data dictionary](DICTIONARY.md) and [research log](RESEARCH_LOG.md).

Run the commands below from the repository root or extracted archive root. The core analysis needs Python 3.10 or newer and the standard library.

## Check the release without a network connection

From a full clone, verify the manifests and recompute all 30,767 annual summaries from the five-year county files, all 12 national analyses, and the primary percentages using separate threshold logic.

```sh
python3 research/exposure/verify.py
```

From the compact archive, verify the three included daily examples and reproduce every national estimate from the full set of annual summaries. The archive includes every figure, CSV, the source manifest and the analysis code.

```sh
python3 research/exposure/verify.py --compact
```

Run the small synthetic tests separately. They exercise leap years, bad dates, duplicates, changing geography, ties, missing values, cutoffs, weighting-specific eligibility and zero denominators.

```sh
python3 -m unittest discover -s research/exposure -v
```

## Check the live CDC data

```sh
python3 research/exposure/acquire.py --nevada
python3 research/exposure/acquire.py --coverage
```

The first command checks all 732 Washoe and Clark county-days in 2020. The second checks total and nonmissing row counts for all 15,391 observed county-years and the 30,767 available annual means. Neither downloads all national predictions. Network errors and source revisions can interrupt these independent checks.

## Rebuild the graphics

The three figures are available as PNG and SVG. To render fresh copies in a separate folder, create a virtual environment. The pinned optional dependencies were tested with Python 3.14.6. The renderer can vary across machines.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r research/exposure/requirements.txt
.venv/bin/python research/exposure/figures.py --out rebuilt-figures
```

## Build from the federal source

Use the full repository for this step. The compact archive omits the app's name and geometry files. Allow roughly 400 MB for the raw extract plus space for output. Keep the raw CSV outside Git. The download paginates by year in deterministic code and date order. If a request fails and leaves a partial file, select a fresh destination for the next attempt.

```sh
python3 research/exposure/acquire.py --download ../pm25-2018-2022.csv
.venv/bin/python research/exposure/build.py ../pm25-2018-2022.csv --out ../rebuilt-study --parquet --figures
python3 research/exposure/verify.py ../rebuilt-study
```

For an existing extract supply its path to the builder. Omit both optional flags to use just the standard library. The build accepts changes in raw ordering and CSV quoting only if all normalized daily series match the pinned manifest. A mismatch requires review and a new study version. No source values are imputed. The two app dependencies supply only labels and polygon identifiers. Analysis eligibility is determined from the daily file.

Project maintainers can generate the compact archive after a full build with `python3 research/exposure/archive.py`. This packages files from `public/study` and the study scripts. It does not distribute raw inputs.

**Source** · Centers for Disease Control and Prevention. National Environmental Public Health Tracking Network. [EPA Downscaler daily county PM₂.₅ predictions](https://data.cdc.gov/d/53mz-4zqd). Accessed December 25, 2026. Use for statistical reporting and analysis under the source terms. Interpretations are independent of CDC and EPA.
