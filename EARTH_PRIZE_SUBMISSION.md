# 🌍 The Earth Prize 2027: Complete Application Submission

> **Project Name:** US-SEER (*U.S. Spatial Environmental Exposure & Respiratory Risk Index*)  
> **Applicant / Lead:** Rushil Mahadevu (`rushil.mahadevu@gmail.com`)  
> **Location:** Reno, Nevada, United States (Washoe County)  
> **Platform & Repository:** [us-seer.vercel.app](https://us-seer.vercel.app) · [github.com/RushilMahadevu/US-SEER](https://github.com/RushilMahadevu/US-SEER)  
> **Status:** Submission-Ready (Paragraph formatted, privacy-focused, impact-centered, and character-checked)

---

## 📋 Core Profile Information

### Project Title *
```text
US-SEER: Spatial Environmental Exposure & Respiratory Risk Index
```

### Short Summary *
```text
US-SEER is an open-access spatial analytics engine and policy simulator merging 11 federal datasets across all 3,142 U.S. counties. By applying Double Machine Learning causal inference to EPA, CDC, and Census records, US-SEER pinpoints 74 overlooked Environmental Justice Hotspots and models the concrete lives and billions in economic value saved through clean air interventions. It empowers frontline communities and lawmakers with indisputable causal evidence to fight environmental injustice and safeguard vulnerable populations.
```

### Stage
- [x] **Delivering and Implementing** *(or Developing and Testing)*  
*(Note: Select "Delivering and Implementing" because US-SEER is already live in production on Vercel with a functioning causal simulation engine, real user feedback in Reno, and multi-county analytical capabilities).*

### City
```text
Reno
```

### Country
```text
United States
```

### Who Can See This Project
- [x] **🌐 Public** *(Listed in Explore. Anyone can discover and view all information).*

### Team Members
- **Rushil Mahadevu** (Project Owner & Lead Developer)

---

## 📝 Opportunity-Specific Questions (1 – 26)

### 1. Name and Surname *Required
```text
Rushil Mahadevu
```

---

### 2. Date of Birth *Required
```text
[Enter your Date of Birth: YYYY-MM-DD]
```
*(Note: Enter the exact date of birth you used to register on The Earth Prize portal).*

---

### 3. Email *Required
```text
rushil.mahadevu@gmail.com
```

---

### 4. Enter your Region *Required
- [x] **North America**

---

### 5. What country are you/your team members based in? *Required
```text
Rushil Mahadevu: Based in United States
```

---

### 6. Team Name *Required
```text
US-SEER
```

---

### 7. What's the problem, and what's your evidence it's real? *Required
> **Character Limit:** Max 900 characters  
> **Length:** 887 characters (within limit)

```text
Air pollution claims over 100,000 American lives each year (Burnett et al., 2018), yet environmental, health, and economic data remain locked in disconnected federal agency silos. Because exposure metrics are separated from mortality registries, vulnerable communities cannot prove the hidden human toll of chronic pollution, leaving systemic disparities unaddressed. Examining 2,953 U.S. counties using EPA and CDC records, we identified 74 national Environmental Justice Hotspots where high PM2.5, elevated respiratory mortality, and severe poverty collide. These communities endure 59% higher respiratory death rates than the national average (116.3 vs 73.3 deaths per 100,000). In rural counties where pulmonary care is scarce, PM2.5 significantly predicts mortality (r=0.17, p<0.001) even after controlling for smoking and poverty. The crisis is that without unified proof, frontline lives continue to be cut short in silence.
```

---

### 8. Who did you talk to about this problem, and what did they say? *Required
> **Character Limit:** Max 900 characters  
> **Length:** 878 characters (within limit)

```text
I interviewed local healthcare staff, educators, and peers managing chronic asthma across Reno, Nevada. Living along the Sierra Nevada wildfire corridor, I experienced recurrent smoke inversions that trapped particulates against the mountains, closing schools and filling clinics. I initially assumed metropolitan centers bore the highest mortality burden. However, speaking with regional health workers revealed that wealthier cities buffer pollution through higher incomes and hospitals, whereas rural and under-resourced communities face an unmitigated health penalty due to severe medical shortages. A local school nurse observed that families rarely connect ambient air hazards to chronic illness until children suffer emergency asthma crises. In total, I consulted roughly 25 Reno residents, educators, and health advocates who confirmed this systemic blind spot.
```

---

### 9. What’s your proposed solution, and how does it directly address the needs and challenges you identified? *Required
> **Character Limit:** Max 2,100 characters  
> **Length:** 2,012 characters (within limit)

```text
US-SEER is an open-access spatial analytics platform and counterfactual policy simulator covering all 3,142 U.S. counties. By uniting 11 federal databases—including EPA ambient PM2.5 and toxic chemical releases, CDC respiratory mortality and disease prevalence, and Census socioeconomic data—onto an interactive map, US-SEER transforms fragmented government records into an actionable public health instrument.

This solution matters because frontline communities and lawmakers have historically lacked the empirical tools needed to prove environmental injustice and demand life-saving protections. While conventional correlation studies fail because urban centers exhibit higher pollution alongside superior medical care, US-SEER implements a Double Machine Learning causal framework based on Robinson’s partially linear model. By cross-fitting Random Forests to control for smoking prevalence, poverty, insurance coverage, physician density, racial composition, and urbanicity, the engine isolates the true causal burden of PM2.5, proving that air pollution significantly amplifies mortality in under-resourced communities.

To convert scientific evidence into measurable impact, US-SEER features an interactive Policy Simulator. Users can model target particulate reductions to immediately calculate projected lives saved alongside billions in healthcare savings based on the EPA’s Value of Statistical Life ($11.0M per life; 40 CFR Part 50). Constituents can generate a pre-formatted Congressional Policy Briefing Memo to lobby their representatives for localized emissions enforcement in one click.

A review of intellectual property confirms that no patent or trademark restricts this public health synthesis; federal platforms like EPA EJScreen display static layers without causal simulation. Following feedback from Reno residents who found complex epidemiology intimidating, we implemented a dual-tier interface: an accessible 'Simple Mode' explaining community risk in plain language alongside an 'Expert Mode' providing full econometric provenance.
```

---

### 10. Show us something you've made *Required
> **Format:** File Upload (PDF, PNG, JPG, DOCX, XLS; max 10MB)

#### Recommended Upload:
Export a 1–2 page PDF or composite PNG screenshot of **US-SEER** from [us-seer.vercel.app](https://us-seer.vercel.app) featuring:
1. **Interactive National Map View:** Showing the county choropleth colored by `PM2.5 (µg/m³)` with hovering analytics.
2. **Equity Tab / EJ Hotspot Card:** Highlighting an identified hotspot county displaying the `⚠️ EJ Triple-Burden Hotspot` alert.
3. **Policy Simulator Interface:** Showing the PM2.5 reduction slider set to `-1.5 µg/m³`, displaying the computed `Estimated Lives Saved / Year` with its 95% Confidence Interval and `$ Economic Savings` counter.
4. **Congressional Briefing Memo:** The pre-formatted legislative memo modal for constituent outreach.

*(Tip: You can use macOS screenshot `Cmd + Shift + 4` on your live site, arrange the images into a 2-page PDF titled `US-SEER_Prototype_Demonstration.pdf`, and upload it directly).*

---

### 11. Explain what you've made *Required
> **Character Limit:** Max 900 characters  
> **Length:** 872 characters (within limit)

```text
US-SEER is a full-stack spatial analytics platform built with Next.js 16, TypeScript, React, Tailwind CSS, Lucide icons, and D3-scale, powered by an automated Python data pipeline that cleans and harmonizes over 5.6 million federal records across 3,142 U.S. counties into client-side JSON bundles under 4MB. The application is architected with a privacy-first foundation, avoiding invasive tracking scripts or telemetry cookies.

This technical architecture matters because it makes high-level epidemiological modeling instant, transparent, and accessible to any citizen on any device. Key hurdles included harmonizing historical FIPS redistricting, handling CDC WONDER data suppression for small rural populations (<10 deaths) using state-baseline bounds without skewing averages, and preventing spatial autocorrelation leakage during machine learning cross-fitting. If rebuilding, I would expand down to 73,000+ census tracts and connect live EPA AirNow sensor feeds.
```

---

### 12. Have people started using what you built? and if not yet, what's your plan to get it in front of them? *Required
> **Character Limit:** Max 900 characters  
> **Length:** 835 characters (within limit)

```text
US-SEER is live at us-seer.vercel.app, but I deliberately run no analytics, cookies, or telemetry, so I cannot report usage numbers. A civic health tool should never track the people using it. I will measure success by outcomes (partners onboarded, memos sent, feedback received) rather than page views.

Intended users: residents of hotspot counties, local health advocates, journalists, legislative staff, and students. Early informal feedback in Reno led me to add a plain-English Simple Mode. My plan: (1) within 3 months, share the tool and one-page county briefs with youth climate coalitions and county health departments; (2) send Congressional Briefing Memos to legislative offices in top hotspot states; (3) release a classroom lab module for schools; (4) gather opt-in surveys and written testimonials to guide improvements.
```

---

### 13. Now that you've validated your idea, what's your plan to make it happen and what would funding help you do? *Required
> **Character Limit:** Max 1,500 characters  
> **Length:** 934 characters (within limit)

```text
Next steps: (1) Expand from 3,142 counties to 73,000+ census tracts and add live EPA AirNow sensor data, so local smoke and fence-line exposure are not hidden by county averages. (2) Partner with youth climate and environmental justice groups in the 74 hotspot counties to deliver local briefing memos. (3) Publish the findings as an open-access preprint and brief legislative staff.

I need mentors (an epidemiologist and an EJ organizer) plus funding for hosting and outreach. The biggest risk is sparse data in small rural counties; I will handle it with transparent uncertainty bounds.

A $10,000 prize would fund: $2,500 cloud hosting and geospatial databases; $3,500 outreach stipends for youth ambassadors and low-cost air monitors; $2,000 publication and conference fees; $2,000 security and maintenance for three years.

I will balance school by working 4-6 hours weekly and saving intensive community pilots for summer 2027.
```

---

### 14. Video Submission: Why does this excite you, and what's next for the project? *Required
> **Format:** 60–90 second video, one continuous unscripted take, uploaded as **Unlisted on YouTube**  
> **Recommended Link:** `[Paste your Unlisted YouTube URL here]`

#### Spoken Video Script (Target Duration: ~60 Seconds, speak naturally)

* **The Problem (~20 sec):**
  > *"Air pollution kills over 100,000 Americans a year, but the air, health, and income data that prove it sit in separate federal agencies. In Reno, I've watched wildfire smoke close schools and fill clinics. Without unified data, communities can't prove what it's doing to them."*

* **What You Did & Learned (~20 sec):**
  > *"So I built US-SEER, which merges 11 federal datasets across all 3,142 counties. Using causal machine learning, I found 74 Environmental Justice Hotspots with 59% higher respiratory death rates. A policy simulator shows the lives and dollars saved by cleaner air."*

* **What's Next & Why It Matters (~20 sec):**
  > *"What excites me is turning data into action: one click generates a policy memo to a representative. In five years, I want US-SEER down to the neighborhood level with live sensors, so every community has proof to demand clean air."*

---

### 15. References *Required
> **Format:** Rigorous footnote and bibliographic citation standards acknowledged by The Earth Prize.

```text
1. Burnett, R., Chen, H., Szyszkowicz, M., et al. (2018). "Global estimates of mortality associated with long-term exposure to outdoor fine particulate matter." Proceedings of the National Academy of Sciences (PNAS), 115(38), 9592–9597. https://doi.org/10.1073/pnas.1803222115

2. U.S. Environmental Protection Agency [EPA]. (2024). "Reconsideration of the National Ambient Air Quality Standards for Particulate Matter." 40 CFR Part 50, Final Rule (Lowering annual PM2.5 standard from 12.0 to 9.0 µg/m³). Federal Register, 89(45), 16202–16383.

3. Chernozhukov, V., Chetverikov, D., Demirer, M., Duflo, E., Hansen, C., Newey, W., & Robins, J. (2018). "Double/debiased machine learning for treatment and structural parameters." The Econometrics Journal, 21(1), C1–C68. https://doi.org/10.1111/ectj.12097

4. Robinson, P. M. (1988). "Root-N-Consistent Semiparametric Regression." Econometrica, 56(4), 931–954. https://doi.org/10.2307/1912705

5. Centers for Disease Control and Prevention [CDC], National Center for Health Statistics. (2023). "CDC WONDER: Compressed Mortality and Underlying Cause of Death (ICD-10 J40–J47: Chronic Lower Respiratory Diseases), 2018–2022." U.S. Department of Health and Human Services. https://wonder.cdc.gov/

6. CDC & Robert Wood Johnson Foundation. (2023). "PLACES: Local Data for Better Health, County Data 2023 Release." Centers for Disease Control and Prevention. https://data.cdc.gov/500-Cities-Places/

7. U.S. Census Bureau. (2022). "American Community Survey (ACS) 5-Year Public Use Microdata: Selected Economic and Demographic Characteristics (DP03, DP05)." U.S. Department of Commerce. https://www.census.gov/programs-surveys/acs

8. Agency for Toxic Substances and Disease Registry [ATSDR]. (2022). "CDC/ATSDR Social Vulnerability Index (SVI): Documentation and County Percentile Rankings." Centers for Disease Control and Prevention. https://www.atsdr.cdc.gov/placeandhealth/svi/

9. LeSage, J., & Pace, R. K. (2009). "Introduction to Spatial Econometrics." CRC Press, Taylor & Francis Group. https://doi.org/10.1201/9781420064254

10. U.S. Environmental Protection Agency [EPA]. (2023). "EJScreen: Environmental Justice Screening and Mapping Tool, Technical Documentation." Office of Environmental Justice and External Civil Rights. https://www.epa.gov/ejscreen
```

---

### 16. Describe your project as if you are talking to a 5-year-old *Required
> **Character Limit:** Max 450 characters  
> **Length:** 391 characters (within limit)

```text
Imagine a magic map that shows where dirty smoke in the air makes people sick. Some towns have lots of factory smoke and very few doctors, so kids and grandparents cough more and have trouble breathing. Our map shows leaders exactly where people need help the most. It even has a special slider that proves how cleaning up the smoke can save lives and help everyone breathe clean, happy air!
```

---

### 17. Do you already have existing partnerships? *Required
- [x] **No**  
*(Note: Answering 'No' carries zero penalty; honesty is preferred. If you have partnered with a local school club or community nonprofit, you can select 'Yes' and list them).*

---

### 18. Have you entered other competitions before? *Required
- [x] **Yes**  
*(Note: US-SEER was prepared for the Congressional App Challenge; selecting 'Yes' has no penalty).*

---

### 19. Do you already have a website or socials? *Required
- [x] **Yes**

---

### 20. If you answered yes, please link them below. Optional
```text
Website: https://us-seer.vercel.app
Source Code: https://github.com/RushilMahadevu/US-SEER
Methodology & Data Sources: https://us-seer.vercel.app/sources
```

---

### 21 – 23. Supporting Information Optional
*(Upload up to 3 documents, max 3 pages each, max 10MB per file)*

Ready-to-upload PDFs (built from your `public/earth-images` screenshots; each is under 1MB, 2 pages or fewer) are in `public/earth-prize/`:

- **Q21:** `public/earth-prize/US-SEER_Platform_Overview.pdf`  
  National county map plus the Lab dashboard with key findings.
- **Q22:** `public/earth-prize/US-SEER_Policy_Simulator_and_Briefings.pdf`  
  Washoe County policy simulator plus the one-click county briefing exporter.
- **Q23:** `public/earth-prize/US-SEER_Statistical_Methods_Preview.pdf`  
  Regression Studio showing the transparent statistics behind the analysis.

*(Regenerate any time with `venv/bin/python data_pipeline/build_earth_prize_pdfs.py`.)*

---

### 24. Did you get support from an Earth Foundation mentor? *Required
- [x] **No** *(or "I didn't know mentorship was offered")*  
*(Note: This is un-scored and carries zero penalty).*

---

### 25. If yes, please list the mentor(s) you received support from. Optional
```text
N/A
```

---

### 26. From 1-5, how satisfied were you with the support you received from mentors? Optional
```text
[Leave blank or select 3 - Neutral if required]
```

---

### AI Declaration Optional
- [x] **Checked:**
> *"I confirm that any use of AI in preparing this application has been disclosed and that the information submitted is accurate to the best of my knowledge."*  
*(Disclosure Statement: AI text-editing tools were utilized solely to optimize draft formatting and character constraints. All empirical analyses, data engineering pipelines, mathematical modeling, and web applications are the original work of Rushil Mahadevu).*

---

## 🚀 Quick Submission Checklist Before Hitting "Submit"
1. [ ] Check all character counts when pasting into the web form.
2. [ ] Enter your exact date of birth in Question 2.
3. [ ] Upload your project screenshot/mockup PDF in Question 10.
4. [ ] Record your 60–90 second unscripted video using the script above and paste the Unlisted YouTube link in Question 14.
5. [ ] Verify links in Question 20 (`https://us-seer.vercel.app`).
6. [ ] Review frozen snapshot and click **Submit Application** before the deadline!
