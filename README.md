# US-SEER · What does an annual average hide?

[Explore the county map](https://us-seer.vercel.app/map) · [Download the study kit](https://us-seer.vercel.app/study/reproduce.zip)

Select Washoe County in 2020 and switch from **Annual mean** to **Median day** to see how its rank changes.

Washoe County, Nevada had a higher annual mean modeled PM₂.₅ than Clark County in 2020, but a lower median day. How often does the choice of statistic change which counties look most exposed?

![Daily modeled concentrations in Washoe and Clark counties on the same scale](public/study/figures/nevada.png)

**26.34%** of the highest tenth by annual mean fell outside the highest tenth by median day, averaged across 2018–22. This analysis covers 3,059 county codes with five complete years of county-mean predictions. It describes exposure rankings and does not establish personal exposure or health effects.

[Research note](research/exposure/MANUSCRIPT.md) · [One-minute tour](public/walkthrough.mp4) · [Protocol](research/exposure/PROTOCOL-2026-12-25.md) · [Data sources](DATA_SOURCES.md) · [Citation](CITATION.cff) · [Release notes](CHANGELOG.md)

## Reproduce the result

From this repository with Python 3.10 or newer, run the offline check.

```sh
python3 research/exposure/verify.py
```

Prefer a smaller download? Extract [the study kit](public/study/reproduce.zip) and run the same command with `--compact` from its root. No account, key or notebook is required. For acquisition, figures and the Parquet mirror see [the study guide](research/exposure/README.md).

## Run the application

Use Node 22.12+ and npm. The release includes the derived study files and requires no environment variables.

```sh
git clone https://github.com/RushilMahadevu/us-seer.git
cd us-seer
npm ci
npm run dev
```

Open [the hosted map](https://us-seer.vercel.app/map), [the local atlas](http://localhost:3000/map) or [the Nevada comparison](http://localhost:3000/compare?version=pm25-v1&a=32031&b=32003&year=2020&weight=county&metric=mean&peak=10&cohort=fixed&day=2020-09-13&tolerance=0.15&reduction=0). Select **Median day**, change the daily estimate to population weighted and try 2021. Use **Download ZIP** to reconstruct the comparison offline with `python3 reproduce.py`. Copying the link saves the date, counties, weighting, cohort, metric and assumptions. The separate peak-day exercise holds the original highest dates fixed. It is an arithmetic sensitivity analysis.

Run `npx playwright install chromium` and `npm run branding` to regenerate the icons and social cards from the bundled 2020 county means and map geometry.

## How the release works

- Python validates 5,620,774 county-days. Every available series needs a complete year. [Inclusion decisions](public/study/inclusion.csv), [dictionary](research/exposure/DICTIONARY.md), [hashes](public/study/checksums.sha256) and [analysis history](research/exposure/RESEARCH_LOG.md) travel with the release.
- Next.js renders the map from bundled TopoJSON and a selected annual summary. County details, city search, reports and the comparison load on demand. A typed study specification drives links, calculations and the downloadable verifier. Unavailable study versions fail visibly.
- [Lab](http://localhost:3000/lab) reports all 12 sensitivity settings and a [Nevada EPA monitor comparison](research/validation/README.md) using 3,650 paired dates. Monitoring sites and county models represent different spatial scales and may share inputs.
- [Sources](http://localhost:3000/sources) separates modeled exposure, annual observations and population context. The mortality extract is crude and pooled. The geographic prediction pipeline is tested with synthetic data while [Study 2](public/validation/study2-protocol.md) awaits reviewed age-adjusted outcomes.

### Map controls

Use ⌘/Ctrl + K to search by county, city or FIPS. Open **Study year** to switch years, weighting or county sets. The sliders icon controls the legend, boundaries and hover details. The list icon opens a county table for keyboard navigation. The county panel includes daily concentrations, health and census context, and methods. On phones, tap the county name to open the panel. Use **More actions** for link sharing, simplified explanations and the Nevada example.

The interface uses self-hosted Geist Sans for headings and explanations, Geist Mono for controls and measurements, Phosphor icons and local [Motion Primitives adaptations](app/motion-primitives/README.md). It respects reduced-motion preferences.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
python3 -m unittest discover -s research/exposure
python3 -m unittest discover -s research/validation
```

Use [the validation setup](research/validation/README.md) for NumPy-dependent tests. [CI](.github/workflows/verify.yml) runs both suites. See [performance measurements](docs/PERFORMANCE.md) and the [user-test protocol](docs/USER_TEST.md). The walkthrough uses Playwright and FFmpeg against a production server on port 4145, via `node scripts/walkthrough.mjs`.

Developed with OpenAI Codex assistance. The exploratory examples preceded the locally frozen national protocol. Independent scientific review and human usability testing remain open. Acknowledge the CDC National Environmental Public Health Tracking Network and EPA Downscaler, accessed December 25, 2026. Interpretations are independent of the agencies. See [data use and licensing](DATA_SOURCES.md).
