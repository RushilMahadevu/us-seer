# Study 2 · Does a peak measure add predictive information?

**Protocol v1 · December 25, 2026 · Blocked for real outcomes.** The original project contains a crude mortality rate. We have no verified age-adjusted extract. No empirical analysis of mortality was run. Synthetic data exercise software only. This is a dated local specification with no independent registration.

## Question and estimand

For counties with eligible data, does adding the share of modeled PM₂.₅ concentrated in the ten highest days improve prediction of pooled 2018–22 age-adjusted chronic lower respiratory disease mortality in held-out US regions? Compare models by the difference in county-weighted mean absolute error (MAE) per 100,000, peak model minus mean model. A negative difference favors including peaks. Report every fold, even when positive. Individual exposure, interventions, temporal ordering and future risk cannot be inferred from contemporaneous county-level data.

## Data gate

Use one row per county in the fixed county-mean cohort of Study 1. Require all 3,059 codes in the reviewed eligibility file, with an explicit reason for any exclusion. Start from the [Study 1 exposure summaries](../study/county-years.csv). Use the day-weighted mean of all five annual means, accounting for the leap year, and the equally weighted mean of the five ten-day shares, in percentage points. Never replicate the outcome across years.

Accept only a verified residence-based age-adjusted underlying-cause rate per 100,000 for ICD-10 J40–J47, all ages, sexes and races combined, 2018–2022 pooled, standardized to the 2000 US population. Keep source suppression and reliability flags, and require 95% intervals for eligible rates. Exclude suppressed, missing, unreliable, unmatched-geography and incomplete-covariate records. Do not reconstruct withheld values. Verify terms and available measures against the [CDC WONDER documentation](https://wonder.cdc.gov/wonder/help/ucd-expanded.html) at analysis time. Document allowed use, the exact extract and review of at least three source comparisons independently. No download, acceptance of terms or publication of outcomes occurs here.

Verify smoking prevalence, poverty percentage, [USDA rural–urban continuum codes](https://www.ers.usda.gov/data-products/rural-urban-continuum-codes), geographic vintages and county coordinates. Require a written record of each source, vintage, definition, boundary decisions and suppression handling. These are manual reviews. A correct input schema alone cannot establish provenance.

## Frozen comparison

- Form four outer folds from [US Census regions](https://www2.census.gov/geo/pdfs/maps-data/maps/reference/us_regdiv.pdf), using the state part of FIPS. Each county is evaluated once. Report exclusion counts, included versus excluded exposure summaries, regional composition and covariate coverage. Require at least ten eligible counties per fold. This operational minimum is a guard against tiny test sets.
- Fit three ridge regressions. The baseline uses adult current smoking percentage, share below the poverty line and a nonmetro indicator (RUCC 4–9). Model two adds mean PM₂.₅. Model three also adds peak share. All use the same rows. Do not include outcome-derived predictors, demographics inferred from the outcome or coordinates.
- Within each outer training set choose the penalty for each model separately by holding out one remaining fold at a time. Minimize pooled absolute error across those validation counties. Choose the first minimum on the ordered grid 0.01, 0.1, 1, 10, 100. Use summed squared training error plus penalty times squared slopes, with an unpenalized intercept. Standardize predictors to training mean and population standard deviation at every fit. Constant training columns get unit scale.
- Report county-weighted MAE overall, by held-out region and metro status. Show a centroid residual plot for the two exposure models and descriptive Moran’s I on the pooled out-of-fold residuals. Use directed row-standardized eight nearest neighbors by spherical centroid distance, ties resolved by ascending FIPS. Residual means observed minus predicted. Four large geographic folds do not provide many independent blocks. Report fold variation without a sampling confidence interval or p-value.
- Repeat with a deterministic shuffle preserving fold sizes, with a 100 km training exclusion around held-out county centroids in both inner and outer splits, and with only counties whose 95% interval width is at most their rate. This last threshold is a sensitivity analysis distinct from the source reliability flag. If a sensitivity has insufficient support, record why. Keep primary results regardless of the sign or magnitude of change.

## Before interpreting any future run

Check the exclusions table and geographic pattern of missingness. Document potential leakage from the timing and modeling of the source covariates. Verify that spatial buffers did not remove an entire training region. Interpret differences as prediction errors on the eligible cohort, conditional on measurement and suppression. Review any prospective release separately under the applicable data terms. The runner only writes private local files.
