"use client";

import { type PointerEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CaretLeftIcon } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { CaretRightIcon } from "@phosphor-icons/react/dist/csr/CaretRight";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { useData } from "./data";
import { AnimatedBackground } from "../motion-primitives/animated-background";
import styles from "./Validation.module.css";

type Comparison = {
  year: number;
  fips: string;
  county: string;
  sites: number;
  days: number;
  modelMean: number;
  observedMean: number;
  bias: number;
  mae: number;
  peakOverlap: number;
  peakCount: number;
  figure: string;
};
type Release = { version: string; rows: Comparison[] };
type Daily = [
  date: string,
  model: number,
  sitesMean: number,
  sites: number,
  modelPeak: boolean,
  monitorPeak: boolean,
];

const format = (value: number) => value.toFixed(2);
const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const millis = 86400000;

function chooseMonitor(fips: string, day?: string) {
  const url = new URL(window.location.href);
  if (fips === "32031") url.searchParams.delete("monitor");
  else url.searchParams.set("monitor", fips);
  if (day) url.searchParams.set("monitorDay", day);
  else url.searchParams.delete("monitorDay");
  window.history.replaceState(null, "", url);
}

function PairedChart({
  row,
  selectedDay,
}: {
  row: Comparison;
  selectedDay: string | null;
}) {
  const { data, error } = useData<Daily[]>(
    "/validation/" + row.fips + "-" + row.year + ".json",
  );
  const [preview, setPreview] = useState<number>();
  if (error || (data && data.length !== row.days)) {
    return (
      <p role="alert">
        The daily comparison is unavailable.{" "}
        <a href={row.figure}>Open the static chart</a>
      </p>
    );
  }
  if (!data) return <p role="status">Loading paired days…</p>;

  const first = Date.UTC(row.year, 0, 1);
  const span = (Date.UTC(row.year, 11, 31) - first) / millis;
  const days = data.map((d) => (Date.parse(d[0]) - first) / millis);
  const max = Math.max(...data.map((d) => Math.max(d[1], d[2])));
  const floor = Math.min(
    0,
    Math.floor(Math.min(...data.map((d) => Math.min(d[1], d[2])))),
  );
  const step = Math.max(1, Math.ceil((max - floor) / 4));
  const ceiling = floor + 4 * step;
  const requested = data.findIndex((d) => d[0] === selectedDay);
  const current =
    preview ??
    (requested >= 0
      ? requested
      : data.reduce((best, d, i) => (d[1] > data[best][1] ? i : best), 0));
  const select = (index: number) => {
    setPreview(undefined);
    chooseMonitor(row.fips, data[index][0]);
  };
  const [date, model, observed, sites, modelPeak, monitorPeak] = data[current];
  const label = dateLabel.format(new Date(date));
  const x = (i: number) => (100 * days[i]) / span;
  const y = (n: number) => (100 * (ceiling - n)) / (ceiling - floor);
  const nearest = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const day = (span * (event.clientX - box.left)) / box.width;
    return days.reduce(
      (best, d, i) =>
        Math.abs(d - day) < Math.abs(days[best] - day) ? i : best,
      0,
    );
  };
  const path = (column: 1 | 2) =>
    data
      .map((d, i) => {
        const command = i && days[i] === days[i - 1] + 1 ? "L" : "M";
        return command + x(i).toFixed(2) + "," + y(d[column]).toFixed(2);
      })
      .join("");
  const peakText =
    modelPeak && monitorPeak
      ? "Top ten in both series"
      : modelPeak
        ? "Top ten in the model only"
        : monitorPeak
          ? "Top ten at monitors only"
          : "Outside both top tens";
  const description =
    label +
    ", " +
    row.year +
    ". Model " +
    format(model) +
    ", monitors " +
    format(observed) +
    " micrograms per cubic meter across " +
    sites +
    " sites. " +
    peakText +
    ".";

  return (
    <div className={styles.graph}>
      <div className={styles.legend}>
        <span>Daily PM₂.₅ (µg/m³)</span>
        <span className={styles.model}>County model</span>
        <span className={styles.observed}>Site average</span>
      </div>
      <div
        className={styles.plot}
        onPointerMove={(event) => {
          if (event.pointerType !== "touch") setPreview(nearest(event));
        }}
        onPointerLeave={() => setPreview(undefined)}
        onPointerDown={(event) => select(nearest(event))}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={styles.grid} style={{ top: i * 25 + "%" }}>
            <span>{ceiling - i * step}</span>
          </span>
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={
            row.county +
            " daily PM₂.₅ in " +
            row.year +
            ". Use the day slider to inspect individual dates."
          }
        >
          <path d={path(2)} stroke="var(--station)" strokeDasharray="4 2" />
          <path d={path(1)} stroke="var(--accent)" />
        </svg>
        <span className={styles.cursor} style={{ left: x(current) + "%" }}>
          <i style={{ top: y(observed) + "%", background: "var(--station)" }} />
          <i style={{ top: y(model) + "%", background: "var(--accent)" }} />
        </span>
        <div className={styles.months} aria-hidden="true">
          {["Jan", "Mar", "May", "Jul", "Sep", "Nov"].map((m, i) => (
            <span
              key={m}
              style={{
                left:
                  (100 * (Date.UTC(row.year, i * 2, 1) - first)) /
                    millis /
                    span +
                  "%",
              }}
            >
              {m}
            </span>
          ))}
        </div>
      </div>
      {selectedDay !== null && requested < 0 && (
        <p role="alert">
          The linked date has no paired data. Showing the highest paired model
          day.
        </p>
      )}
      <div className={styles.slider}>
        <button
          type="button"
          aria-label="Previous paired day"
          disabled={current === 0}
          onClick={() => select(current - 1)}
        >
          <CaretLeftIcon size={16} />
        </button>
        <input
          type="range"
          min={0}
          max={data.length - 1}
          value={current}
          aria-label="Inspect a paired monitor date"
          aria-valuetext={description}
          onChange={(event) => select(Number(event.target.value))}
        />
        <button
          type="button"
          aria-label="Next paired day"
          disabled={current === data.length - 1}
          onClick={() => select(current + 1)}
        >
          <CaretRightIcon size={16} />
        </button>
      </div>
      <div className={styles.readout}>
        <strong>{label}</strong>
        <span className={styles.model}>Model {format(model)}</span>
        <span className={styles.observed}>
          Monitors {format(observed)} ({sites} {sites === 1 ? "site" : "sites"})
        </span>
        <small>{peakText}</small>
      </div>
    </div>
  );
}

function MonitorComparison({ year }: { year: number }) {
  const { data, error } = useData<Release>("/validation/monitors.json");
  const query = useSearchParams();
  const fips = query.get("monitor") ?? "32031";
  const counties = data?.rows.filter((row) => row.year === year);
  const row = counties?.find((d) => d.fips === fips);
  if (error || (data && (!row || data.version !== "nv-monitor-v1"))) {
    return (
      <p role="alert">
        Monitor results are unavailable for this year.{" "}
        <a href="/validation/paired-days.csv">Download the paired dates</a>
      </p>
    );
  }
  if (!row) return <p role="status">Loading Nevada monitors…</p>;
  return (
    <>
      <div className={styles.heading}>
        <h2>Do monitors see the same peaks?</h2>
        <div
          className={styles.selector + " segments"}
          role="group"
          aria-label="Nevada monitor county"
        >
          <AnimatedBackground value={fips}>
            {(counties ?? []).map((d) => (
              <button
                type="button"
                data-id={d.fips}
                key={d.fips}
                aria-pressed={d.fips === fips}
                onClick={() => {
                  if (d.fips !== fips) chooseMonitor(d.fips);
                }}
              >
                {d.county}
              </button>
            ))}
          </AnimatedBackground>
        </div>
      </div>
      <p className={styles.summary} aria-live="polite">
        In {row.county} County in {year}, the model and the average of reporting
        sites shared{" "}
        <strong>
          {row.peakOverlap} of {row.peakCount}
        </strong>{" "}
        highest dates.
      </p>
      <div className={styles.results}>
        <PairedChart
          row={row}
          key={row.figure}
          selectedDay={query.get("monitorDay")}
        />
        <table className={styles.table}>
          <caption>
            {row.county} County · {year}
          </caption>
          <tbody>
            <tr>
              <th scope="row">Eligible monitoring sites</th>
              <td>{row.sites}</td>
            </tr>
            <tr>
              <th scope="row">Paired days</th>
              <td>{row.days}</td>
            </tr>
            <tr>
              <th scope="row">Modeled mean</th>
              <td>{format(row.modelMean)}</td>
            </tr>
            <tr>
              <th scope="row">Monitor mean</th>
              <td>{format(row.observedMean)}</td>
            </tr>
            <tr>
              <th scope="row">Model minus monitors</th>
              <td>
                {row.bias > 0 ? "+" : ""}
                {format(row.bias)}
              </td>
            </tr>
            <tr>
              <th scope="row">Mean absolute difference</th>
              <td>{format(row.mae)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>Concentrations in µg/m³ on paired dates.</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className={styles.note}>
        Select a date on the chart or slider to include it in the study link.
        This comparison always uses the county mean and ten highest days. EPA
        sites qualify with at least 75% of dates in every quarter. Each day
        gives equal weight to reporting sites. Monitors measure specific
        locations and may contribute to the county model, so this check cannot
        establish independent accuracy.
      </p>
      <div className={styles.links}>
        <a href="/validation/reproduce.zip" download>
          <DownloadSimpleIcon size={15} /> Reproduce this comparison
        </a>
        <a href={row.figure} download>
          Chart SVG
        </a>
        <a href="/validation/paired-days.csv" download>
          Paired dates CSV
        </a>
        <a href="/validation/sites.csv" download>
          Site coverage CSV
        </a>
        <a href="/validation/methods.md" download>
          Monitor methods
        </a>
      </div>
    </>
  );
}

export default function Validation({ year }: { year: number }) {
  return (
    <div className={styles.validation}>
      <section
        className={styles.monitors}
        id="monitors"
        aria-label="Nevada monitoring sites"
      >
        <div className="eyebrow">03 / Nevada monitors</div>
        <MonitorComparison year={year} />
      </section>
      <section className={styles.future} id="study-2">
        <div className={styles.label}>Study 2 · Awaiting verified data</div>
        <h3>Do peaks help predict county respiratory mortality?</h3>
        <p>
          We plan to compare prediction errors with and without peak share,
          holding out one US region at a time. The available mortality rates are
          crude. The study requires verified age-adjusted rates, uncertainty
          intervals and suppression flags for 2018–2022. No health results are
          available.
        </p>
        <a href="/validation/study2-protocol.md" download>
          <DownloadSimpleIcon size={15} /> Study 2 protocol
        </a>
      </section>
    </div>
  );
}
