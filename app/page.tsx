"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { ArrowRight, ArrowUpRight, Crosshair, MapPin, Search, Wind } from "lucide-react";
import { fetchCountyData, fetchCitiesData, type CityEntry } from "./_lib/data-utils";
import { performSearch, type SearchResultItem } from "./_lib/search-utils";
import type { CountyDataMap } from "./_lib/types";
import Header from "./_components/header/Header";
import s from "./landing.module.css";

const layers = [
  { key: "pm25Avg", label: "Air pollution", title: "Fine particle pollution", unit: "µg/m³", detail: "Annual average PM₂.₅" },
  { key: "mortalityRate", label: "Lung health", title: "Respiratory mortality", unit: "per 100k", detail: "Deaths per 100,000 residents" },
  { key: "overallRisk", label: "Vulnerability", title: "Overall health vulnerability", unit: "/100", detail: "Composite environmental and health index" },
] as const;
const layerColors = [
  ["#fef9c3", "#fde68a", "#fbbf24", "#f97316", "#dc2626", "#991b1b"],
  ["#dbeafe", "#93c5fd", "#60a5fa", "#3b82f6", "#2563eb", "#1e40af"],
  ["#34d399", "#a3e635", "#facc15", "#fb923c", "#ef4444", "#991b1b"],
];
const places = [
  { fips: "32031", label: "Washoe, NV", name: "Washoe County", state: "Nevada", note: "Start in the Sierra Nevada" },
  { fips: "48201", label: "Harris, TX", name: "Harris County", state: "Texas", note: "Explore the Gulf Coast" },
  { fips: "42003", label: "Allegheny, PA", name: "Allegheny County", state: "Pennsylvania", note: "Look closer at the Rust Belt" },
];

export default function LandingPage() {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<CountyDataMap>({});
  const [cities, setCities] = useState<CityEntry[]>([]);
  const [darkMode, setDarkMode] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [layer, setLayer] = useState(0);
  const [fips, setFips] = useState("32031");
  const metric = layers[layer];
  const colors = layerColors[layer];
  const county = data[fips];
  const results = useMemo(() => performSearch(query, data, cities).slice(0, 5), [query, data, cities]);
  const thresholds = useMemo(() => {
    const values = Object.values(data).map(c => c[metric.key]).filter((v): v is number => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
    return [1, 2, 3, 4, 5].map(n => values[Math.floor(values.length * n / 6)] ?? 0);
  }, [data, metric.key]);

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains("dark"));
    let cancelled = false;
    fetchCountyData().then(d => { if (!cancelled) setData(d); }).catch(() => { if (!cancelled) setLoadError(true); });
    fetchCitiesData().then(d => { if (!cancelled) setCities(d); });
    const shortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", shortcut);
    return () => { cancelled = true; window.removeEventListener("keydown", shortcut); };
  }, []);

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch { /* Theme still works without storage. */ }
  }

  function selectResult(result: SearchResultItem) {
    const params = new URLSearchParams();
    if (result.fips) params.set("fips", result.fips);
    if (result.coordinates) {
      params.set("lng", String(result.coordinates[0]));
      params.set("lat", String(result.coordinates[1]));
      params.set("zoom", String(result.zoom || 4));
    }
    if (!result.fips && !result.coordinates) params.set("search", result.title);
    router.push(`/map?${params}`);
  }

  function displayValue(value: number | undefined, digits = 1) {
    return typeof value === "number" && Number.isFinite(value) ? value.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits }) : "—";
  }

  const countyName = county?.County_Name?.split(",")[0] || "Washoe County";
  const countyState = county?.County_Name?.split(",").slice(1).join(",").trim() || "Nevada";

  return (
    <div className={s.page}>
      <div className={s.headerWrap}>
        <Header activeView="home" isDarkMode={darkMode} onToggleDarkMode={toggleTheme} onOpenSearch={() => searchRef.current?.focus()} />
      </div>

      <main>
        <section className={s.hero} aria-labelledby="hero-title">
          <div className={s.intro}>
            <h1 id="hero-title">An environmental mapping tool <span>made for everyone.</span></h1>
            <p className={s.heroCopy}>See air pollution and respiratory health data for your county, compare places, and explore the factors behind the numbers.</p>
            <div className={s.searchArea} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setSearchOpen(false); }}>
              <form className={s.search} onSubmit={e => { e.preventDefault(); setSearchOpen(true); if (results[0]) selectResult(results[0]); else searchRef.current?.focus(); }} role="search">
                <Search size={20} aria-hidden="true" />
                <input ref={searchRef} aria-label="Find your city, county, or state" aria-controls={searchOpen && query ? "place-results" : undefined} aria-expanded={searchOpen && !!query} placeholder="Your city, county, or state" value={query} onFocus={() => setSearchOpen(true)} onChange={e => { setQuery(e.target.value); setSearchOpen(true); }} onKeyDown={e => { if (e.key === "Escape") setSearchOpen(false); if (e.key === "ArrowDown") { e.preventDefault(); document.querySelector<HTMLButtonElement>("#place-results button")?.focus(); } }} />
                <button type="submit" aria-label="Search places"><ArrowRight size={20} /></button>
              </form>
              {searchOpen && query && <div id="place-results" className={s.results}>
                {results.length ? results.map(result => <button key={result.id} onClick={() => selectResult(result)}><MapPin size={16} /><span><strong>{result.title}</strong><small>{result.subtitle}</small></span><ArrowUpRight size={15} /></button>) : <p>{loadError ? "County data is unavailable. You can still open the atlas below." : Object.keys(data).length ? "No places found. Try a county or state name." : "Loading places…"}</p>}
              </div>}
            </div>
            <div className={s.tryPlaces}><span>Or start with</span>{places.map(place => <button key={place.fips} onClick={() => setFips(place.fips)} aria-pressed={fips === place.fips}>{place.label}</button>)}</div>
          </div>

          <div className={s.atlas}>
            <div className={s.atlasHeading}><span><Crosshair size={14} /> COUNTY MAP</span><span>SELECT A LAYER</span></div>
            <div className={s.layerTabs} role="group" aria-label="Map data layer">{layers.map((item, i) => <button key={item.key} aria-pressed={layer === i} onClick={() => setLayer(i)}>{item.label}</button>)}</div>
            <div className={s.mapCanvas}>

              <ComposableMap projection="geoAlbersUsa" projectionConfig={{ scale: 1050 }} width={800} height={510} className={s.map} role="img" aria-label={`United States county map showing ${metric.title.toLowerCase()}. Use the county buttons below to explore examples.`}>
                <Geographies geography="/data/counties-10m.json">{({ geographies }) => geographies.map(geo => {
                  const id = String(geo.id).padStart(5, "0");
                  const value = data[id]?.[metric.key];
                  const fill = typeof value === "number" && Number.isFinite(value) ? colors[thresholds.filter(t => value > t).length] : "var(--muted)";
                  return <Geography key={geo.rsmKey} geography={geo} fill={fill} stroke={id === fips ? "var(--foreground)" : "var(--card)"} strokeWidth={id === fips ? 1.8 : 0.3} tabIndex={-1} aria-hidden="true" onClick={() => { if (data[id]) setFips(id); }} style={{ default: { outline: "none" }, hover: { fill: "var(--primary)", outline: "none", cursor: "pointer" }, pressed: { outline: "none" } }}><title>{data[id]?.County_Name || geo.properties.name}: {displayValue(value)} {metric.unit}</title></Geography>;
                })}</Geographies>
              </ComposableMap>
              <div className={s.legend}><span>{metric.title}</span><div><small>Lower</small><span className={s.swatches}>{colors.map(color => <i key={color} style={{ background: color }} />)}</span><small>Higher</small></div><small>Six quantile groups · uncolored: unavailable</small></div>
            </div>
            <div className={s.countyCard} aria-live="polite">
              <div className={s.countyTop}><span className={s.countyKicker}><MapPin size={13} /> SELECTED COUNTY</span><span>FIPS {fips}</span></div>
              <div className={s.countyTitle}><h2>{countyName}<small>{countyState}</small></h2><Link href={`/map?fips=${fips}&metric=${metric.key}`} aria-label={`Explore ${countyName}`}><ArrowUpRight size={23} /></Link></div>
              <div className={s.countyMetrics}><div><span>{metric.label}</span><strong>{displayValue(county?.[metric.key])}<small>{metric.unit}</small></strong></div><div><span>Residents</span><strong>{county ? displayValue(county.population, 0) : "—"}</strong></div></div>
              <p>{loadError ? "Preview unavailable. Open the atlas to try again." : `${metric.detail} · From the project’s compiled dataset`}</p>
            </div>
            <div className={s.atlasFoot}><span>EPA + CDC + U.S. CENSUS</span><Link href={`/map?fips=${fips}&metric=${metric.key}`}>Open in map <ArrowUpRight size={14} /></Link></div>
          </div>
        </section>

        <div className={s.sourceStrip}><p>Where the<br /><strong>data comes from</strong></p><span>EPA <small>Air & industrial releases</small></span><span>CDC <small>Respiratory health</small></span><span>U.S. Census <small>Community context</small></span><Link href="/sources">Sources & methods <ArrowUpRight size={16} /></Link></div>

        <section id="closer-look" className={s.closer}>
          <div className={s.sectionIntro}><h2>Pollution, health,<br />and local context.</h2><p>How does air pollution compare with lung disease in your county? What changes when you account for poverty or smoking? Start with the map to see these measures together.</p><Link href="/map">Browse the map <ArrowRight size={17} /></Link></div>
          <div className={s.layerStory}>
            <Link href="/map?metric=pm25Avg"><span className={s.storyNumber}>01</span><div><h3>Air pollution</h3><p>Explore fine particle pollution and reported industrial toxic releases, county by county.</p></div><span className={s.storyTag}>EXPOSURE</span><ArrowUpRight size={19} /></Link>
            <Link href="/map?metric=mortalityRate"><span className={s.storyNumber}>02</span><div><h3>Respiratory health</h3><p>Look at respiratory mortality, asthma, and COPD alongside environmental conditions.</p></div><span className={s.storyTag}>HEALTH</span><ArrowUpRight size={19} /></Link>
            <Link href="/map?metric=overallRisk"><span className={s.storyNumber}>03</span><div><h3>Community conditions</h3><p>Add poverty, income, and access to care to understand the context behind a place.</p></div><span className={s.storyTag}>CONTEXT</span><ArrowUpRight size={19} /></Link>
          </div>
        </section>

        <section className={s.paths} aria-labelledby="paths-title"><div className={s.pathsHeading}><h2 id="paths-title">Map & research tools</h2></div><div className={s.pathGrid}>
          <Link href="/map" className={s.path}><MapPin size={23} strokeWidth={1.4} /><span>MAP</span><h3>County map</h3><p>Find local environmental and health measures. Compare places and take a closer look at the differences.</p><strong>Open the map <ArrowUpRight size={18} /></strong></Link>
          <Link href="/lab" className={s.path}><Wind size={24} strokeWidth={1.4} /><span>LAB</span><h3>Research lab</h3><p>Explore statistical relationships and test hypothetical pollution reductions in the research lab.</p><strong>Open the lab <ArrowUpRight size={18} /></strong></Link>
          <div className={s.methodNote}><h3>About the data</h3><p>The datasets cover different years, and some counties have missing values. County averages don’t describe everyone who lives there, and a statistical link doesn’t prove that one factor caused another.</p><Link href="/sources">Read the methods & limitations <ArrowUpRight size={16} /></Link></div>
        </div></section>


      </main>
      <footer className={s.footer}><div><Link href="/" className={s.footerBrand}>US-SEER</Link><p>U.S. Spatial Environmental Exposure<br />& Respiratory Risk Index</p></div><nav aria-label="Footer"><Link href="/map">Map</Link><Link href="/lab">Lab</Link><Link href="/sources">Sources & methods</Link></nav></footer>
    </div>
  );
}
