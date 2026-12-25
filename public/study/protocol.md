# What does an annual average hide?
## Study 1 protocol · pm25-v1 · December 25, 2026

**Frozen at 21:37 UTC before calculating the national top-group comparisons.** This is a local, dated specification without independent preregistration. Prior exploration covered source counts, missing values, date coverage, the selected Washoe, Clark and Madera examples and their ranks, and a search for counties with similar means and contrasting peaks. The examples are illustrative. They were chosen after inspecting the data.

### Question

Among source counties with complete modeled daily PM₂.₅ estimates in 2018–22, what percentage of the highest tenth by annual mean falls outside the highest tenth by median daily concentration in the same year?

### Scope and exclusions

Use CDC National Environmental Public Health Tracking Network / EPA Downscaler daily county-level PM₂.₅, dataset 53mz-4zqd. Source CSV SHA-256 is `7dfecddf026d7e2ede68e303172a921a424cc14a36ff02c7d97584a489aae103`. Use the daily county mean field `pm25_mean_pred` in µg/m³. Do not use the within-day spatial median field. Require one record per source county FIPS per Gregorian date including February 29. Abort on duplicate or invalid dates, malformed codes, negative or nonfinite reported concentrations. Exclude incomplete series separately for each weighting. Never substitute a zero for a blank.

Use the intersection of complete source FIPS across the five years for that weighting. Retain all eligible source codes regardless of matches to the application name table or map polygons. Document mismatches and incomplete series. Stable codes do not guarantee identical geographic boundaries. This is a study of the supplied geography, with no reconstructed boundary crosswalk and no health join.

### Primary analysis

1. For each complete county-year calculate the arithmetic mean and median across days, averaging the middle pair for even years. Use full-precision values before display rounding.
2. For each measure, rank highest first using one plus the number strictly higher. Include all counties with rank at most ceil(0.10 × eligible count). Include all ties at the boundary.
3. Report the count in each group and the count in the mean group outside the median group. Express the latter as a percentage of the full mean group. Average these five percentages with equal weights. Every county has one vote. No regulatory threshold is implied.

### Prespecified checks

- Cross county-mean and population-weighted daily predictions (`pm25_pop_pred`) with fixed and annual complete cohorts and 5%, 10% and 20% cutoffs. Publish all 12 specifications, including primary. The population option changes the within-county predictions and can change coverage. It never weights county votes.
- Report Spearman rank correlation with average ranks for ties. Report median and maximum absolute changes in descending competition rank, and median absolute difference between a county's annual mean and median daily concentration. Publish county-level values. Correlations for constant inputs are undefined.
- For 5, 10 and 20 days, sum the highest k daily values and divide by the sum of all days. Report percentages. Use exactly k days, breaking equal daily ties by earliest date. A zero annual sum gives an undefined share. These concentration summaries do not measure personal dose.
- Produce a linked Nevada daily figure for 2020, yearly national membership changes and a plot of the five-year averages for all specifications. Show limitations and coverage alongside results. Report no sampling confidence intervals for this fixed modeled dataset. Spatial and temporal dependence precludes treating individual days as independent replicates.
- Keep monitor comparisons separate from this ranking analysis. Any paired-site work needs its own eligibility, measurement and overlap documentation. Neither peak origins nor effects on health are estimated here.

Record deviations in the research log, preserve this protocol and assign a new version to any changed primary analysis.
