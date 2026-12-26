import Skeleton from "./Skeleton";
import type { Release } from "./Lab";
import { useData } from "./data";
import { fmt, years } from "./core";
import { useEffect, useState } from "react";
import { AnimatedBackground } from "../motion-primitives/animated-background";
import { InView } from "../motion-primitives/in-view";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/csr/ArrowSquareOut";
import { BookOpenIcon } from "@phosphor-icons/react/dist/csr/BookOpen";
import { CopyIcon } from "@phosphor-icons/react/dist/csr/Copy";
import { DatabaseIcon } from "@phosphor-icons/react/dist/csr/Database";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat";
import { MapTrifoldIcon } from "@phosphor-icons/react/dist/csr/MapTrifold";
import { PulseIcon } from "@phosphor-icons/react/dist/csr/Pulse";
import { RadioIcon } from "@phosphor-icons/react/dist/csr/Radio";
import { StethoscopeIcon } from "@phosphor-icons/react/dist/csr/Stethoscope";
import { UsersIcon } from "@phosphor-icons/react/dist/csr/Users";
import { WindIcon } from "@phosphor-icons/react/dist/csr/Wind";

const files = [
  ["Analysis bundle", "/study/reproduce.zip"],
  ["Dated protocol", "/study/protocol.md"],
  ["Methods and results", "/study/methods.md"],
  ["County-year estimates", "/study/county-years.csv"],
  ["Inclusion by county", "/study/inclusion.csv"],
  ["Sensitivity results", "/study/results.csv"],
  ["Data dictionary", "/study/dictionary.md"],
  ["Version manifest", "/study/release.json"],
  ["File checksums", "/study/checksums.sha256"],
  ["Daily checksums", "/study/daily.sha256"],
  ["Nevada profiles", "/study/figures/nevada.png"],
  ["National results", "/study/figures/membership.png"],
  ["Sensitivity plot", "/study/figures/sensitivity.png"],
  ["Monitor pairs", "/validation/paired-days.csv"],
  ["Site exclusions", "/validation/sites.csv"],
  ["Context audit", "/data/context-audit.json"],
];
const sources = [
  [
    "Fine particles · 2018–2022",
    "https://data.cdc.gov/d/53mz-4zqd",
    "CDC Tracking and EPA Downscaler. Daily county mean or population-weighted predictions in µg/m³. The median is computed across days. These estimates do not identify personal exposure or smoke sources.",
  ],
  [
    "Monitoring sites · 2018–2022",
    "https://www.epa.gov/outdoor-air-quality-data/download-daily-data",
    "EPA AirData daily PM₂.₅ observations compared on paired dates. Site coverage differs from a county average and the prediction model may share inputs.",
  ],
  [
    "Mortality · 2018–2022",
    "https://wonder.cdc.gov/wonder/help/ucd-expanded.html",
    "CDC WONDER, chronic lower respiratory diseases J40–J47. Crude rates per 100,000 pooled over five years. Age composition affects comparisons. Suppressed cells stay unavailable. No annual mortality trend is inferred.",
  ],
  [
    "Adult health · 2022",
    "https://data.cdc.gov/d/fu4u-a9bh",
    "CDC PLACES 2024 county release. Modeled crude prevalence of asthma, COPD and smoking, with 95% intervals. These aggregate estimates do not measure individual outcomes.",
  ],
  [
    "Population · 2018–2022",
    "https://www2.census.gov/programs-surveys/acs/summary_file/2022/table-based-SF/data/5YRData/",
    "ACS five-year estimates. B27001 uses the civilian noninstitutionalized population. B15003 covers adults age 25 and older. B17001 uses people with determined poverty status.",
  ],
  [
    "Health workforce · 2022",
    "https://data.hrsa.gov/topics/health-workforce/ahrf",
    "HRSA area health resources extract. All MDs per 100,000 at the state level, repeated for counties in that state.",
  ],
  [
    "Rurality · 2023",
    "https://www.ers.usda.gov/data-products/rural-urban-continuum-codes",
    "USDA nine-category rural–urban continuum. Codes are categories, with metropolitan counties in groups 1–3.",
  ],
];
const icons = [
  WindIcon,
  RadioIcon,
  PulseIcon,
  HeartbeatIcon,
  UsersIcon,
  StethoscopeIcon,
  MapTrifoldIcon,
];
const tabs = [
  ["catalog", "Data sources", DatabaseIcon],
  ["coverage", "Methods & coverage", BookOpenIcon],
  ["downloads", "Downloads", DownloadSimpleIcon],
] as const;
export default function Sources() {
  const [tab, setTab] = useState("catalog");
  useEffect(() => {
    function sync() {
      setTab(
        tabs.find(([key]) => location.hash === "#" + key)?.[0] ?? "catalog",
      );
    }
    const frame = requestAnimationFrame(sync);
    window.addEventListener("hashchange", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  const [filter, setFilter] = useState("");
  const [copied, setCopied] = useState(false);
  async function cite() {
    const citation =
      "Mahadevu, R. (2026). US-SEER: What does an annual average hide? (v1.0.0-rc.1) [Software]. https://github.com/RushilMahadevu/us-seer";
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copy software citation", citation);
    }
  }

  const { data, error } = useData<Release>("/study/release.json");
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <Skeleton kind="sources" />;
  const c = data.coverage;
  return (
    <div className="stack">
      <div
        className="segments source-tabs surface"
        role="group"
        aria-label="Source sections"
      >
        <AnimatedBackground value={tab}>
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              data-id={id}
              aria-pressed={tab === id}
              onClick={() => {
                setTab(id);
                window.history.replaceState(null, "", "#" + id);
              }}
            >
              <Icon weight={tab === id ? "duotone" : "regular"} size={15} />
              {label}
            </button>
          ))}
        </AnimatedBackground>
      </div>
      <section hidden={tab !== "coverage"} className="surface papersection">
        <div className="eyebrow">
          Release {data.version} / {data.source.accessed}
        </div>
        <h2>Which counties are included?</h2>
        <p>
          {fmt(data.source.rows)} county-days with modeled PM₂.₅. A complete
          year requires a finite prediction for every calendar date. “All five
          years” keeps the same county codes for the selected weighting, even
          when the year changes.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Daily estimate</th>
                {years.map((y) => (
                  <th key={y}>{y}</th>
                ))}
                <th>All five years</th>
              </tr>
            </thead>
            <tbody>
              {(["county", "population"] as const).map((w) => (
                <tr key={w}>
                  <td>
                    {w === "county" ? "County mean" : "Population weighted"}
                  </td>
                  {years.map((y) => (
                    <td key={y}>{fmt(c[w].annual[y])}</td>
                  ))}
                  <td>
                    <b>{fmt(c[w].fixed)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {c.partial.length} codes appear only in 2018–19. Another{" "}
          {c.missingPopulation.length} lack population-weighted estimates in
          2020–22. These gaps are excluded from the relevant comparisons.
          Missing values never count as zero.
        </p>
        <details>
          <summary>Geography and missing records</summary>
          <p>
            Every exposure code has a matching atlas polygon.{" "}
            {c.withoutName.length} historical Connecticut codes use polygon
            names because the context source uses planning regions. Geographic
            boundaries may change even when a code persists.
          </p>
          <p>
            Context has 3,222 records including Puerto Rico. Eleven records have
            no matching polygon. Twenty polygons lack matching context. The
            atlas projection shows the states and DC. Use the table for off-map
            records.
          </p>
          <p>Partial periods (FIPS) · {c.partial.join(", ")}</p>
          <p>Missing population weights · {c.missingPopulation.join(", ")}</p>
        </details>
        <details>
          <summary>Calculation rules and limitations</summary>
          <p>
            Ranks start at one plus the number of strictly higher values. Top
            groups round size up and retain ties. Peak share divides the sum of
            the highest days by the sum over the entire year. Rank change is the
            mean rank minus the median rank.
          </p>
          <p>
            Exposure, context and paired observations retain their own dates and
            coverage. County-level results cannot establish individual risk,
            causality or health benefits from a proposed intervention.
          </p>
          <p>
            Input SHA-256 · <code>{data.source.sha256}</code>
          </p>
        </details>
      </section>
      <section hidden={tab !== "downloads"} className="surface papersection">
        <div className="eyebrow">Reproducibility</div>
        <h2>Downloads</h2>
        <div className="downloads">
          {files.map(([text, url]) => (
            <a key={url} href={url} download>
              {text}
              <DownloadSimpleIcon size={15} />
            </a>
          ))}
        </div>
      </section>
      <section hidden={tab !== "catalog"} className="stack">
        <div className="source-heading lineup surface">
          <h2>Source catalog</h2>
          <button className="action" onClick={cite}>
            <CopyIcon size={14} />
            {copied ? "Copied" : "Copy citation"}
          </button>
          <input
            type="search"
            placeholder="Search sources…"
            aria-label="Search data sources"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <div className="source-grid">
          {sources.map(([name, url, desc], i) => {
            if (
              ![name, desc]
                .join(" ")
                .toLowerCase()
                .includes(filter.trim().toLowerCase())
            )
              return null;
            const Icon = icons[i];
            return (
              <InView
                key={url}
                once
                transition={{ duration: 0.22 }}
                variants={{
                  hidden: { opacity: 0, y: 5 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                <div className="surface source">
                  <a href={url}>
                    <Icon weight="duotone" size={18} />
                    {name}
                    <ArrowSquareOutIcon size={12} />
                  </a>
                  <p>{desc}</p>
                </div>
              </InView>
            );
          })}
        </div>
        <p className="no-results" role="status">
          No matching datasets. Try a source name or measure.
        </p>
        <p className="note">
          Centers for Disease Control and Prevention, National Environmental
          Public Health Tracking Network. Accessed {data.source.accessed}. The
          interpretations are US-SEER’s own.
        </p>
      </section>
    </div>
  );
}
