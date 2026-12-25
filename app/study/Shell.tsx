"use client";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useMemo, useEffect, useCallback } from "react";
import { MotionConfig } from "motion/react";
import { LayerPicker, Picker } from "./Picker";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react/dist/csr/ArrowsLeftRight";
import { CalendarDotsIcon } from "@phosphor-icons/react/dist/csr/CalendarDots";
import { DatabaseIcon } from "@phosphor-icons/react/dist/csr/Database";
import Header from "./Header";
import { useData } from "./data";
import {
  fmt,
  parse,
  pathFor,
  revised,
  rank,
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
  const [collapsed, setCollapsed] = useState(false);
  const [simple, setSimple] = useState(false);
  const [sheet, setSheet] = useState(false);
  const toggle = useCallback(() => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem("usseer_sidebar_collapsed", String(next));
    } catch {}
  }, [collapsed]);
  function simplify() {
    setSimple(!simple);
    try {
      localStorage.setItem("usseer_simple", String(!simple));
    } catch {}
  }
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setCollapsed(
          localStorage.getItem("usseer_sidebar_collapsed") === "true",
        );
        setSimple(localStorage.getItem("usseer_simple") === "true");
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (panel !== "map") return;
    function keyboard(e: KeyboardEvent) {
      if (!e.metaKey && !e.ctrlKey) return;
      if (e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>(".map .search input")?.focus();
      }
      if (e.key === "\\") {
        e.preventDefault();
        toggle();
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [panel, toggle]);
  function reveal() {
    if (collapsed) toggle();
    if (matchMedia("(max-width:767px)").matches) setSheet(true);
  }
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
    if (panel === "map") {
      reveal();
      setFocus((f) => ({ id, step: f.step + 1 }));
    }
  }
  async function share() {
    const url = new URL(path(spec) + location.hash, location.origin).href;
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
  const controls = (
    <div className="controls">
      {overlay ? (
        <button
          className="action"
          onClick={() =>
            window.history.replaceState(null, "", pathFor("map", spec))
          }
        >
          Return to PM₂.₅
        </button>
      ) : (
        <>
          {(panel !== "map" || sheet) && (
            <Picker
              label="Year"
              value={spec.year}
              options={years.map((value) => ({ value, label: String(value) }))}
              onChange={(year) => update({ year })}
            />
          )}
          <Picker<StudySpec["weight"]>
            label="Daily estimate"
            value={spec.weight}
            options={[
              {
                value: "county",
                label: "County mean",
                description: "Average across the county",
              },
              {
                value: "population",
                label: "Population weighted",
                description: "Give more weight to where people live",
              },
            ]}
            onChange={(weight) => update({ weight })}
          />
          <Picker<StudySpec["cohort"]>
            label="County set"
            value={spec.cohort}
            options={[
              {
                value: "fixed",
                label: "All five years",
                description: "Only counties with complete data every year",
              },
              {
                value: "annual",
                label: "Selected year",
                description: "All counties with complete data that year",
              },
            ]}
            onChange={(cohort) => update({ cohort })}
          />
          {(panel === "compare" ||
            (panel === "map" && spec.metric === "peak")) && (
            <Picker
              label="Peak days"
              value={spec.peak}
              options={([5, 10, 20] as const).map((value) => ({
                value,
                label: "Top " + value,
              }))}
              onChange={(peak) => update({ peak })}
            />
          )}
          {panel === "lab" && (
            <Picker
              label="Top group"
              value={cutoff}
              options={[5, 10, 20].map((value) => ({
                value,
                label: "Top " + value + "%",
              }))}
              onChange={(value) =>
                window.history.replaceState(null, "", path(spec, layer, value))
              }
            />
          )}
        </>
      )}
    </div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <Header
        {...{
          spec,
          panel,
          share,
          theme,
          notice,
          collapsed,
          toggle,
          simple,
          simplify,
        }}
      />
      <main className={"wrap " + panel} id="content">
        {panel === "map" ? (
          <h1 className="visually-hidden">County air quality and health map</h1>
        ) : (
          <>
            <div className="lead">
              <div>
                <div className="eyebrow">
                  {panel === "sources"
                    ? "Federal datasets"
                    : panel === "lab"
                      ? "National study"
                      : "Daily PM₂.₅"}{" "}
                </div>
                <h1>
                  {panel === "compare"
                    ? "Compare counties"
                    : panel === "lab"
                      ? "Environmental health lab"
                      : "Data & methods"}
                </h1>
                <p>
                  {panel === "compare"
                    ? simple
                      ? "See how two places compare on the same days."
                      : "Choose two counties, then select a measure to compare their rankings."
                    : panel === "lab"
                      ? simple
                        ? "Do the same counties come out on top when we change how we measure pollution?"
                        : "How much do county rankings change when we switch from the annual mean to the median day?"
                      : simple
                        ? "Find out where the numbers come from and download the files."
                        : "Trace each measure to its source, check coverage or download the study files."}
                </p>
              </div>
              <div className="study-meta">
                <DatabaseIcon weight="duotone" size={14} />
                {panel === "sources"
                  ? "7 federal sources"
                  : fmt(Object.keys(rows).length) + " eligible counties"}
                <span />
                <CalendarDotsIcon weight="duotone" size={14} />
                2018–2022
              </div>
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
                  <ArrowsLeftRightIcon size={16} />
                </button>
                <Search
                  names={props.names}
                  label="Second county"
                  placeholder={props.names[spec.b] || "Find second county"}
                  choose={(id) => choose(id, "b")}
                />
              </div>
            )}

            {panel !== "sources" && controls}
          </>
        )}
        {!names.data || (!table.data && panel !== "map") ? (
          <Busy />
        ) : panel === "map" ? (
          <MapView
            loading={!table.data}
            {...props}
            focus={focus}
            collapsed={collapsed}
            sheet={sheet}
            setSheet={setSheet}
            reveal={reveal}
            search={
              <Search
                label="Find a county, city or FIPS"
                placeholder="Find county, state, city…"
                names={options}
                choose={(id) => choose(id, "a")}
              />
            }
            picker={
              <LayerPicker
                value={layer ?? spec.metric}
                onChange={(name) => {
                  const target = Object.hasOwn(contextLayers, name)
                    ? path(spec, name as Layer)
                    : pathFor(
                        panel,
                        revised(spec, { metric: name as StudySpec["metric"] }),
                      );
                  window.history.replaceState(null, "", target);
                }}
              />
            }
            controls={controls}
            simple={simple}
            share={share}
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
      {panel !== "map" && (
        <footer>
          <span>
            US-SEER <small> / {spec.version}</small>
          </span>
          <span>CDC Tracking · EPA Downscaler · Independent analysis</span>
          <a href="/walkthrough.mp4">Watch the 60-second tour</a>
          <Link href={pathFor("sources", spec)}>
            Methods & data <ArrowUpRightIcon size={13} aria-hidden />
          </Link>
        </footer>
      )}
    </MotionConfig>
  );
}
