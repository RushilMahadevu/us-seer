import type { Panel } from "./core";
import s from "./Skeleton.module.css";

type Kind = Panel | "geography" | "county" | "chart";
const labels: Record<Kind, string> = {
  map: "Loading the county map",
  geography: "Drawing counties",
  county: "Loading county data",
  chart: "Loading daily estimates",
  compare: "Loading county comparison",
  lab: "Loading national estimates",
  sources: "Loading sources",
};

function Lines() {
  return (
    <div className={s.lines}>
      <i />
      <i />
      <i />
    </div>
  );
}
function County() {
  return (
    <>
      <Lines />
      <i className={s.bar} />
      <div className={s.metrics}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <i className={s.chart} />
    </>
  );
}
function Geography() {
  return <i className={s.silhouette} />;
}
function Content({ kind }: { kind: Kind }) {
  switch (kind) {
    case "map":
      return (
        <>
          <div className={s.mapPane}>
            <Geography />
            <div className={s.tools}>
              <i />
              <i />
            </div>
            <i className={s.key} />
          </div>
          <div className={s.aside}>
            <County />
          </div>
        </>
      );
    case "geography":
      return <Geography />;
    case "county":
      return <County />;
    case "chart":
      return <i className={s.chart} />;
    case "sources":
      return (
        <>
          <i className={s.bar} />
          <i className={s.bar} />
          <div className={s.grid}>
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className={s.card}>
                <Lines />
                <i className={s.bar} />
              </div>
            ))}
          </div>
        </>
      );
    case "compare":
      return (
        <>
          <div className={s.card}>
            <Lines />
          </div>
          <div className={s.card}>
            <Lines />
            <div className={s.grid}>
              <i className={s.chart} />
              <i className={s.chart} />
            </div>
          </div>
        </>
      );
    case "lab":
      return (
        <>
          <div className={s.card}>
            <Lines />
            <div className={s.metrics}>
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className={s.card}>
            <Lines />
            <i className={s.chart} />
          </div>
        </>
      );
  }
}

export default function Skeleton({ kind }: { kind: Kind }) {
  return (
    <div className={s.skeleton} data-placeholder={kind} role="status">
      <span className="visually-hidden">{labels[kind]}…</span>
      <div aria-hidden className={s.blocks}>
        <Content kind={kind} />
      </div>
    </div>
  );
}

export function Opening({ panel }: { panel: Panel }) {
  return (
    <>
      <div className={`sitehead ${s.header}`} aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <main id="content" className={`wrap ${panel}`}>
        {panel !== "map" && (
          <div aria-hidden className={s.intro}>
            <Lines />
            {panel === "compare" && <i className={s.bar} />}
            {panel !== "sources" && <i className={s.bar} />}
          </div>
        )}
        <Skeleton kind={panel} />
      </main>
    </>
  );
}
