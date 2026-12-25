"use client";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ChartNoAxesCombined,
  Check,
  Copy,
  Compass,
  Database,
  Map as Atlas,
  Moon,
  Sun,
  ArrowUpRight,
  Columns2,
  ArrowLeftRight,
  Wind,
} from "lucide-react";
import { useData } from "./data";
import {
  defaults,
  parse,
  pathFor,
  revised,
  rank,
  metrics,
  years,
  type StudySpec,
  type Panel,
  type Daily,
  type Summary,
  type StudyProps,
  type Layer,
  type Context,
  contextLayers,
} from "./core";
import Search from "./Search";
import MapView from "./Map";

const Compare = dynamic(() => import("./Compare"), { loading: () => <Busy /> });
const Lab = dynamic(() => import("./Lab"), { loading: () => <Busy /> });
const Sources = dynamic(() => import("./Sources"), { loading: () => <Busy /> });
const links = [
  ["map", "Atlas", Atlas],
  ["compare", "Compare", Columns2],
  ["lab", "Research", ChartNoAxesCombined],
  ["sources", "Data", Database],
] as const;
function Busy() {
  return (
    <div className="loading" role="status">
      Loading study data…
    </div>
  );
}
function ErrorView({ error }: { error: string }) {
  return (
    <main className="loading" role="alert">
      {error}
      <Link href="/map" className="primary">
        Open the atlas
      </Link>
      <button className="action" onClick={() => window.location.reload()}>
        Retry
      </button>
    </main>
  );
}
export default function Shell({ panel }: { panel: Panel }) {
  const params = useSearchParams();
  const query = new URLSearchParams(params.toString());
  const legacy = params.get("view");
  if (legacy === "analysis" || legacy === "lab") panel = "lab";
  if (legacy === "sources" || legacy === "data") panel = "sources";
  const oldLayer = query.get("metric") ?? "";
  if (oldLayer === "overallRisk" || Object.hasOwn(contextLayers, oldLayer)) {
    query.delete("metric");
    if (oldLayer !== "overallRisk") query.set("layer", oldLayer);
  }
  const layer = query.get("layer");
  if (
    (layer && !Object.hasOwn(contextLayers, layer)) ||
    (query.has("cutoff") && !["5", "10", "20"].includes(query.get("cutoff")!))
  )
    return <ErrorView error="Unknown layer or cutoff. Check the study link." />;
  let spec: StudySpec;
  try {
    spec = parse(query);
  } catch (e) {
    return (
      <ErrorView error={e instanceof Error ? e.message : "Invalid link"} />
    );
  }
  return (
    <Workspace
      spec={spec}
      panel={panel}
      layer={
        layer && Object.hasOwn(contextLayers, layer)
          ? (layer as Layer)
          : undefined
      }
      cutoff={
        ["5", "20"].includes(query.get("cutoff") ?? "")
          ? Number(query.get("cutoff"))
          : 10
      }
    />
  );
}

function Workspace({
  panel,
  spec,
  layer,
  cutoff,
}: {
  panel: Panel;
  spec: StudySpec;
  layer?: Layer;
  cutoff: number;
}) {
  const query = useSearchParams();
  const [notice, setNotice] = useState("");
  const [focus, setFocus] = useState({ id: "", step: 0 });
  const names = useData<Record<string, string>>("/study/names.json");
  const context = useData<Context>(
    layer ? "/data/county_data.json" : undefined,
  );
  const contextId = query.get("context");
  const options = useMemo(
    () =>
      context.data
        ? Object.fromEntries(
            Object.entries(context.data).map(([id, row]) => [
              id,
              row.County_Name,
            ]),
          )
        : (names.data ?? {}),
    [context.data, names.data],
  );
  const table = useData<Record<string, Summary>>(
    "/study/summary/" + spec.year + "-" + spec.weight + ".json",
  );
  const rows = useMemo(
    () => rank(table.data ?? {}, spec.cohort, spec.peak),
    [table.data, spec.cohort, spec.peak],
  );
  const a = useData<Daily>(
    names.data?.[spec.a] && panel !== "sources"
      ? "/study/daily/" + spec.a + ".json"
      : undefined,
  );
  const b = useData<Daily>(
    names.data?.[spec.b] && panel === "compare"
      ? "/study/daily/" + spec.b + ".json"
      : undefined,
  );
  function path(next: StudySpec, context = layer, group = cutoff) {
    const extra: Record<string, string> = {};
    if (panel === "map" && context) {
      extra.layer = context;
      if (contextId) extra.context = contextId;
    }
    if (panel === "lab") {
      extra.cutoff = String(group);
      if (query.get("monitor") === "32003") extra.monitor = "32003";
      const monitorDay = query.get("monitorDay");
      if (monitorDay?.startsWith(next.year + "-"))
        extra.monitorDay = monitorDay;
    }
    return pathFor(panel, next, extra);
  }
  function update(patch: Partial<StudySpec>) {
    const url = new URL(path(revised(spec, patch)), location.origin);
    if (patch.a) url.searchParams.delete("context");
    window.history.replaceState(null, "", url);
  }
  function choose(id: string, key: "a" | "b") {
    if (layer && !names.data?.[id]) {
      const url = new URL(path(spec), location.origin);
      url.searchParams.set("context", id);
      window.history.replaceState(null, "", url);
    } else update({ [key]: id });
    if (panel === "map") setFocus((f) => ({ id, step: f.step + 1 }));
  }
  async function share() {
    const url = new URL(path(spec), location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied");
      setTimeout(() => setNotice(""), 2200);
    } catch {
      window.prompt("Copy this study URL", url);
    }
  }
  function theme() {
    const el = document.documentElement;
    el.dataset.theme = el.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("theme", el.dataset.theme);
    } catch {}
  }
  if (contextId && layer && context.data && !context.data[contextId])
    return <ErrorView error="Context county unavailable." />;
  const error = names.error || table.error || a.error || b.error;
  if (error) return <ErrorView error={error} />;
  if (names.data && (!names.data[spec.a] || !names.data[spec.b]))
    return <ErrorView error="County code outside this exposure release." />;
  const props: StudyProps = {
    spec,
    update,
    names: names.data ?? {},
    rows,
    dailyA: a.data?.[spec.year]?.[spec.weight] ?? [],
    dailyB: b.data?.[spec.year]?.[spec.weight] ?? [],
  };
  const overlay = panel === "map" && layer;
  return (
    <>
      <header className="sitehead">
        <div className="bar">
          <Link className="brand" href="/map" aria-label="US-SEER home">
            <Wind size={27} strokeWidth={2.3} />
            US-SEER
          </Link>
          <nav aria-label="Research views">
            {links.map(([key, label, Icon]) => (
              <Link
                key={key}
                prefetch={false}
                href={pathFor(key, spec)}
                aria-current={panel === key ? "page" : undefined}
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </nav>
          <div className="utilities">
            <button
              className="theme"
              onClick={theme}
              aria-label="Toggle color theme"
            >
              <Sun size={18} />
              <Moon size={18} />
            </button>
            <button className="action" onClick={share}>
              {notice ? <Check size={15} /> : <Copy size={15} />}
              <span aria-live="polite">{notice || "Copy link"}</span>
            </button>
          </div>
        </div>
      </header>
      <main className={"wrap " + panel} id="content">
        <div className="lead">
          <div>
            <div className="eyebrow">
              <span className="dash" />
              {panel === "sources"
                ? "Methods & downloads"
                : panel === "lab"
                  ? "National study   /   2018–2022"
                  : overlay
                    ? "Population context"
                    : "Modeled PM₂.₅   /   2018–2022"}
            </div>
            <h1>
              {
                {
                  map: overlay ? "County context" : "Air quality by county",
                  compare: "Compare two counties",
                  lab: "What does an annual average hide?",
                  sources: "Data and coverage",
                }[panel]
              }
            </h1>
          </div>
          {panel === "map" && (
            <Link
              className="primary"
              prefetch={false}
              href={pathFor("compare", defaults)}
            >
              <Compass size={17} />
              Explore the Nevada study
              <ArrowUpRight size={16} />
            </Link>
          )}
        </div>
        {panel === "compare" && (
          <div className="pair">
            <Search
              names={props.names}
              label="First county"
              placeholder={props.names[spec.a] || "Find first county"}
              choose={(id) => choose(id, "a")}
            />
            <button
              className="action"
              onClick={() => update({ a: spec.b, b: spec.a })}
              aria-label="Swap counties"
            >
              <ArrowLeftRight size={16} />
            </button>
            <Search
              names={props.names}
              label="Second county"
              placeholder={props.names[spec.b] || "Find second county"}
              choose={(id) => choose(id, "b")}
            />
          </div>
        )}
        {panel !== "sources" && (
          <div className="controls">
            {panel === "map" && (
              <Search
                label="Find a county, city or FIPS"
                placeholder="County, city or FIPS"
                names={options}
                choose={(id) => choose(id, "a")}
              />
            )}
            {panel === "map" && (
              <label>
                Map layer
                <select
                  aria-label="Map layer"
                  value={layer ?? spec.metric}
                  onChange={(e) => {
                    const name = e.target.value;
                    if (Object.hasOwn(contextLayers, name))
                      window.history.replaceState(
                        null,
                        "",
                        path(spec, name as Layer),
                      );
                    else
                      window.history.replaceState(
                        null,
                        "",
                        pathFor(
                          panel,
                          revised(spec, {
                            metric: name as StudySpec["metric"],
                          }),
                        ),
                      );
                  }}
                >
                  <optgroup label="Modeled PM₂.₅">
                    {Object.entries(metrics).map(([key, v]) => (
                      <option key={key} value={key}>
                        {v}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Context · fixed period">
                    {Object.entries(contextLayers).map(([key, v]) => (
                      <option key={key} value={key}>
                        {v}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
            )}
            {!overlay ? (
              <>
                <label>
                  Year
                  <select
                    aria-label="Year"
                    value={spec.year}
                    onChange={(e) => update({ year: Number(e.target.value) })}
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Daily estimate
                  <select
                    aria-label="Daily estimate"
                    value={spec.weight}
                    onChange={(e) =>
                      update({ weight: e.target.value as StudySpec["weight"] })
                    }
                  >
                    <option value="county">County mean</option>
                    <option value="population">Population weighted</option>
                  </select>
                </label>
                <label>
                  County set
                  <select
                    aria-label="County set"
                    value={spec.cohort}
                    onChange={(e) =>
                      update({ cohort: e.target.value as StudySpec["cohort"] })
                    }
                  >
                    <option value="fixed">All five years</option>
                    <option value="annual">Selected year</option>
                  </select>
                </label>
                {(panel === "compare" ||
                  (panel === "map" && spec.metric === "peak")) && (
                  <label>
                    Peak days
                    <select
                      aria-label="Peak days"
                      value={spec.peak}
                      onChange={(e) =>
                        update({
                          peak: Number(e.target.value) as StudySpec["peak"],
                        })
                      }
                    >
                      {[5, 10, 20].map((n) => (
                        <option key={n} value={n}>
                          Top {n}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {panel === "lab" && (
                  <label>
                    Top group
                    <select
                      aria-label="Top group"
                      value={cutoff}
                      onChange={(e) =>
                        window.history.replaceState(
                          null,
                          "",
                          path(spec, layer, Number(e.target.value)),
                        )
                      }
                    >
                      {[5, 10, 20].map((n) => (
                        <option key={n} value={n}>
                          {n}%
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </>
            ) : (
              <button
                className="action"
                onClick={() =>
                  window.history.replaceState(null, "", pathFor("map", spec))
                }
              >
                Return to PM₂.₅
              </button>
            )}
          </div>
        )}
        {!table.data || !names.data ? (
          <Busy />
        ) : panel === "map" ? (
          <MapView
            {...props}
            focus={focus}
            layer={layer}
            contextId={contextId ?? ""}
            contextSelect={(id) => choose(id, "a")}
          />
        ) : panel === "compare" ? (
          !a.data || !b.data ? (
            <Busy />
          ) : (
            <Compare {...props} />
          )
        ) : panel === "lab" ? (
          <Lab {...props} cutoff={cutoff} />
        ) : (
          <Sources />
        )}
      </main>
      <footer>
        <span>
          US-SEER <small> / {spec.version}</small>
        </span>
        <span>CDC Tracking · EPA Downscaler · Independent analysis</span>
        <a href="/walkthrough.mp4">Watch the 60-second tour</a>
        <Link href={pathFor("sources", spec)}>Methods & data ↗</Link>
      </footer>
    </>
  );
}
