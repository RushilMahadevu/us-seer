# What does an annual average hide?

**US-SEER Study 1 · Research note · December 25, 2026 · pm25-v1**

A county can have a high annual mean PM₂.₅ concentration even when most days look relatively ordinary. How often does the choice of summary change which counties appear in the highest tenth?

Across 3,059 source counties with complete modeled daily estimates for 2018–22, **26.34%** of the counties in the highest tenth by annual mean fell outside the highest tenth by median day, averaged across the five years. The annual share ranged from **18.30% in 2019** to **38.56% in 2020**. These rankings describe modeled concentrations. They cannot tell us which metric better predicts illness.

## Two Nevada counties

In 2020, Washoe County had a higher annual mean than Clark County, 9.89 versus 7.74 µg/m³. A typical day told a different story. The median daily concentration was 5.32 in Washoe and 6.72 in Clark. Washoe ranked 98th by mean and 2,466th by median among the same 3,059 counties. The ten highest days contributed 23.48% of the annual sum in Washoe and 8.81% in Clark.

![Two daily profiles on the same scale show higher late-summer peaks in Washoe than in Clark.](../../public/study/figures/nevada.png)

*Figure 1. Each point represents a county-level model prediction. These traces cannot identify the cause of a peak.*

The reversal persisted with population-weighted daily predictions for 2020. The mean was 9.99 in Washoe and 7.80 in Clark, while the median was 5.39 and 6.76 respectively. The reversal disappeared in 2021. Washoe then had both the higher county mean and a slightly higher median, 5.42 versus 5.39 µg/m³.

A second example shows why the weighting choice matters. Washoe and Madera County, California had almost identical annual means in 2021, 11.05 and 11.06 µg/m³, yet their ten highest days contributed 26.52% and 13.63% of their respective sums. With population weighting, the means were 11.11 and 11.59 µg/m³. Both county comparisons were selected after exploration.

## The national comparison

We selected the highest tenth separately for the mean and median of each year's daily predictions. The same 3,059 source counties entered both rankings every year. Each had one vote. We rounded the target count up to 306 and included all ties at the boundary using unrounded values. Neither group exceeded 306 in any primary analysis year. The numerator counts counties present only in the group selected by mean. The denominator counts all counties selected by mean.

![Yearly shares of counties leaving the highest tenth range from 18.30% to 38.56%.](../../public/study/figures/membership.png)

*Figure 2. The denominator is the highest tenth by annual mean. The cutoff was chosen for this study and has no regulatory meaning.*

| Year | Outside / mean group | Outside | Spearman ρ | Median absolute rank change | Largest change | Median absolute concentration gap (µg/m³) |
|---|---:|---:|---:|---:|---:|---:|
| 2018 | 78 / 306 | 25.49% | 0.947 | 110 | 2,395 | 0.64 |
| 2019 | 56 / 306 | 18.30% | 0.972 | 112 | 1,473 | 0.55 |
| 2020 | 118 / 306 | 38.56% | 0.891 | 129 | 2,842 | 0.68 |
| 2021 | 84 / 306 | 27.45% | 0.891 | 182 | 2,858 | 0.96 |
| 2022 | 67 / 306 | 21.90% | 0.962 | 95 | 1,939 | 0.62 |

A high overall rank correlation can coexist with substantial changes near a cutoff. In 2019, ranks correlated at 0.972, yet 56 counties left the highest tenth. Counties with similar concentrations can move many places in rank. The last column shows the median within-county absolute difference between the two summaries, measured in concentration units.

## Sensitivity

![All twelve choices of weighting, cohort and cutoff show the largest changes for the highest five percent.](../../public/study/figures/sensitivity.png)

*Figure 3. The population-weighted series covers five fewer counties in the fixed cohort. The comparison changes coverage as well as weighting.*

The cutoff had the largest influence among the choices examined. With county means and a fixed cohort, five-year average disagreement was 38.17% for the highest 5%, 26.34% for the highest 10% and 18.86% for the highest 20%. Keeping the 10% cutoff and using the population-weighted predictions instead gave 26.99%. Using all complete county series separately each year gave 26.46% for county means and 26.98% for population-weighted predictions. [All 60 yearly results](../../public/study/results.csv) include counts and absolute differences.

## Source and exclusions

We used the [CDC National Environmental Public Health Tracking Network daily county PM₂.₅ dataset](https://data.cdc.gov/d/53mz-4zqd), based on the EPA Downscaler. The local 2018–22 extract contained 5,620,774 distinct county-days. We checked the row counts and nonmissing counts of both fields against the live source for every observed county-year. All 30,767 annual means matched the live source to within 10⁻¹⁰ µg/m³. Both fields also matched for all 732 county-days in the Nevada pair in 2020. We did not independently retrieve every national value.

| Eligibility step | County mean | Population-weighted |
|---|---:|---:|
| Source codes seen at least once | 3,107 | 3,107 |
| Complete series in each of 2018 and 2019 | 3,107 | 3,107 |
| Codes absent in 2020–22 | 48 | 48 |
| Additional codes with missing daily values in 2020–22 | 0 | 5 |
| Complete series in each of 2020, 2021 and 2022 | 3,059 | 3,054 |
| Same codes complete for all five years | 3,059 | 3,054 |
| Source codes excluded because a map polygon was unavailable | 0 | 0 |

The 48 missing codes span 19 states. Their absence from the source remains unexplained. The additional five codes lack all 5,480 population-weighted values for 2020–22. No missing value was filled. All 3,107 source codes matched map polygons. Eight historic Connecticut codes needed map labels because the separate names table used different geography. We retained their source identifiers. The map contains 124 codes without study data. A stable identifier does not establish unchanged boundaries. [Inclusion audit](../../public/study/inclusion.csv)

## Methods and limits

The [dated protocol](../../public/study/protocol.md) preceded the national top-group analysis. It followed preliminary checks of example counties and coverage and has no independent registration. Annual statistics require one valid prediction per calendar day, including leap day. The median for an even number of days averages the middle two values. The peak share divides the sum over the highest 5, 10 or 20 days by the year's sum. A zero denominator leaves the share undefined. Each county's descending rank is one plus the number strictly above it. We used average ranks for ties in Spearman correlation. We averaged five yearly percentages with equal weights.

The annual mean uses the magnitude of every peak. The median describes the middle of the daily distribution. Neither summarizes the entire profile. The analysis does not estimate individual exposure, explain the origins of peaks or quantify health outcomes. Estimates are conditional on model inputs, available geography and these dates. Because the results summarize a fixed set of related model predictions, we report changes across specifications without attaching sampling confidence intervals to ranks.

**Source acknowledgment.** Centers for Disease Control and Prevention. National Environmental Public Health Tracking Network. EPA Downscaler. Accessed December 25, 2026. Interpretations are those of US-SEER and are independent of CDC and EPA. Use the data only for statistical reporting and analysis under the [source terms](https://data.cdc.gov/d/53mz-4zqd).

[Data dictionary](../../public/study/dictionary.md) · [Release manifest](../../public/study/release.json) · [County summaries](../../public/study/county-years.csv)
