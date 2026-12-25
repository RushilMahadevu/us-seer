"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { CaretLeftIcon } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { CaretRightIcon } from "@phosphor-icons/react/dist/csr/CaretRight";
import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { GridNineIcon } from "@phosphor-icons/react/dist/csr/GridNine";
import { PrinterIcon } from "@phosphor-icons/react/dist/csr/Printer";
import { TableIcon } from "@phosphor-icons/react/dist/csr/Table";
import { pathFor, reducedMean, type StudyProps } from "./core";
import {
  BUCKETS,
  COLORS,
  MONTHS,
  color,
  complete,
  findPeers,
  makeDays,
  peakDays,
  type Days,
} from "./compareData";
import { Picker } from "./Picker";
import { AnimatedBackground } from "../motion-primitives/animated-background";
import s from "./Compare.module.css";

type CalendarProps = {
  days: Days;
  values: number[];
  name: string;
  peaks: Set<number>;
  selected: number;
  shown: number;
  select: (index: number) => void;
  inspect: (index: number | null) => void;
};

function Calendar({
  days,
  values,
  name,
  peaks,
  selected,
  shown,
  select,
  inspect,
}: CalendarProps) {
  const root = useRef<HTMLDivElement>(null);
  const months = useMemo(
    () => MONTHS.map((_, i) => days.filter((d) => d.month === i)),
    [days],
  );

  function move(event: KeyboardEvent, index: number) {
    const { month, day } = days[index];
    const direction = event.key === "ArrowUp" ? -1 : 1;
    const adjacent = months[month + direction];
    let target: number | undefined;
    switch (event.key) {
      case "ArrowRight":
        target = index + 1;
        break;
      case "ArrowLeft":
        target = index - 1;
        break;
      case "ArrowUp":
      case "ArrowDown":
        if (adjacent)
          target = adjacent[Math.min(day, adjacent.length) - 1].index;
        break;
      case "Home":
        target = months[month][0].index;
        break;
      case "End":
        target = months[month][months[month].length - 1].index;
        break;
      default:
        return;
    }
    event.preventDefault();
    if (target !== undefined && days[target]) {
      select(target);
      root.current
        ?.querySelector<HTMLButtonElement>(`[data-index="${target}"]`)
        ?.focus();
    }
  }

  return (
    <div className={s.calendar}>
      <div className={s.calendarTitle}>
        <h4>{name}</h4>
        <span className={s.dayReadout}>
          {days[shown].label} <b>{values[shown].toFixed(2)}</b>
        </span>
      </div>
      <div
        ref={root}
        role="group"
        aria-label={`Daily PM₂.₅ in ${name}. Use left and right to change days, up and down to change months.`}
        onPointerLeave={() => inspect(null)}
        onFocus={() => inspect(null)}
      >
        <div className={s.month} aria-hidden>
          <span />
          {Array.from({ length: 31 }, (_, i) => (
            <span key={i}>{i === 0 || (i + 1) % 5 === 0 ? i + 1 : ""}</span>
          ))}
        </div>
        {months.map((dates, month) => (
          <div className={s.month} key={month}>
            <span aria-hidden>{MONTHS[month]}</span>
            {dates.map(({ index, label }) => (
              <button
                key={index}
                type="button"
                className={s.cell}
                style={{ backgroundColor: color(values[index]) }}
                data-index={index}
                data-shown={index === shown}
                data-peak={peaks.has(index)}
                tabIndex={index === selected ? 0 : -1}
                aria-pressed={index === selected}
                aria-label={`${label}, ${values[index].toFixed(2)} µg/m³${peaks.has(index) ? ", peak day" : ""}`}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") inspect(index);
                }}
                onClick={() => select(index)}
                onKeyDown={(event) => move(event, index)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function DailyProfiles({ spec, names, dailyA, dailyB, update }: StudyProps) {
  const { a, b, year, peak, day } = spec;
  const days = useMemo(() => makeDays(year), [year]);
  const [table, setTable] = useState(false);
  const [preview, inspect] = useState<number | null>(null);
  const selected = Math.max(
    0,
    days.findIndex((d) => d.iso === day),
  );
  const shown = preview != null && days[preview] ? preview : selected;
  const lists = useMemo(
    () => [
      { name: names[a] || a, values: dailyA, peaks: peakDays(dailyA, peak) },
      { name: names[b] || b, values: dailyB, peaks: peakDays(dailyB, peak) },
    ],
    [a, b, names, dailyA, dailyB, peak],
  );
  const tableRows = useRef<(HTMLTableRowElement | null)[]>([]);

  function select(index: number) {
    if (!days[index]) return;
    inspect(null);
    update({ day: days[index].iso });
    if (table) tableRows.current[index]?.scrollIntoView({ block: "nearest" });
  }

  function moveRow(event: KeyboardEvent, index: number) {
    const step: Record<string, number> = {
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      Home: 0,
      End: days.length - 1,
    };
    if (!Object.hasOwn(step, event.key)) return;
    event.preventDefault();
    const target = step[event.key];
    select(target);
    tableRows.current[target]?.querySelector("button")?.focus();
  }

  return (
    <section className={s.profiles} aria-labelledby="profiles-title">
      <div className={s.sectionHead}>
        <h3 id="profiles-title">Daily concentrations</h3>
        <div
          className={s.switch + " segments"}
          role="group"
          aria-label="Daily view"
        >
          <AnimatedBackground value={table ? "table" : "calendar"}>
            <button
              type="button"
              data-id="calendar"
              aria-pressed={!table}
              onClick={() => setTable(false)}
            >
              <GridNineIcon weight={!table ? "duotone" : "regular"} size={15} />
              Calendars
            </button>
            <button
              type="button"
              data-id="table"
              aria-pressed={table}
              onClick={() => {
                setTable(true);
                requestAnimationFrame(() =>
                  tableRows.current[selected]?.scrollIntoView({
                    block: "nearest",
                  }),
                );
              }}
            >
              <TableIcon weight={table ? "duotone" : "regular"} size={15} />
              Table
            </button>
          </AnimatedBackground>
        </div>
      </div>
      <div className={s.profileControls}>
        <div className={s.legend} aria-label="Daily modeled PM₂.₅ color scale">
          {BUCKETS.map((min, i) => (
            <span key={min}>
              <i style={{ backgroundColor: COLORS[i] }} />
              {min}+
            </span>
          ))}
          <span>µg/m³</span>
          <span>
            <i className={s.mark} />
            Top {peak} days
          </span>
        </div>
        <div className={s.datePicker}>
          <button
            type="button"
            disabled={!selected}
            aria-label="Previous day"
            onClick={() => select(selected - 1)}
          >
            <CaretLeftIcon size={17} />
          </button>
          <input
            type="date"
            aria-label="Inspect the same date in both counties"
            value={days[selected].iso}
            min={days[0].iso}
            max={days[days.length - 1].iso}
            onChange={(e) =>
              select(days.findIndex((d) => d.iso === e.target.value))
            }
          />
          <button
            type="button"
            disabled={selected === days.length - 1}
            aria-label="Next day"
            onClick={() => select(selected + 1)}
          >
            <CaretRightIcon size={17} />
          </button>
        </div>
      </div>
      <div className={table ? s.printOnly : s.calendars}>
        {lists.map((item, i) => (
          <Calendar
            key={i}
            {...item}
            {...{ days, shown, selected, select, inspect }}
          />
        ))}
      </div>
      {table && (
        <div
          className={s.dailyTable}
          tabIndex={0}
          role="region"
          aria-label="Daily concentrations in micrograms per cubic meter"
        >
          <table>
            <thead>
              <tr>
                <th>{year}</th>
                {lists.map(({ name }, i) => (
                  <th key={i}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map(({ index, iso, label }) => (
                <tr
                  key={iso}
                  ref={(el) => {
                    tableRows.current[index] = el;
                  }}
                  data-active={selected === index}
                >
                  <th scope="row">
                    <button
                      type="button"
                      aria-pressed={selected === index}
                      tabIndex={selected === index ? 0 : -1}
                      onClick={() => select(index)}
                      onKeyDown={(event) => moveRow(event, index)}
                    >
                      {label}
                    </button>
                  </th>
                  {lists.map(({ values, peaks }, i) => (
                    <td key={i}>
                      {peaks.has(index) && (
                        <span className={s.peakLabel}>Peak </span>
                      )}
                      {values[index].toFixed(2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className={s.note}>
        {table
          ? "Choose a date to pin it to the study link. Use up and down to move one day at a time."
          : "Select a day in either calendar to pin it to both. Use the arrow keys to move by day or month."}{" "}
        {table ? "Peak labels" : "Dots"} mark each county’s {peak} highest days.
        Ties go to the earlier date. These modeled values cannot identify a
        spike’s cause or an individual’s exposure.
      </p>
    </section>
  );
}

function Summary({ spec, rows, names, update }: StudyProps) {
  const { a, b, year, peak, metric } = spec;
  const key = `peak${peak}` as const;
  const ids = [a, b];
  const left = rows[a],
    right = rows[b];
  const n = Object.keys(rows).length.toLocaleString("en-US");
  const field = metric === "peak" ? key : metric;
  const delta = left[field] - right[field];
  const winner = delta > 0 ? a : b;
  const measure = {
    mean: "annual mean",
    median: "median day",
    peak: "peak share",
    shift: "rank shift",
  }[metric];
  const title =
    delta === 0
      ? "The counties tie on " + measure + "."
      : (names[winner] || winner) +
        (metric === "shift"
          ? " has the higher signed rank change."
          : " ranks higher by " + measure + ".");
  const interpretation = {
    mean: "Each day counts equally in the average. A few extreme days can pull it upward.",
    median:
      "Half the days fall at or below the median. A few extreme days have less influence here.",
    peak: `This is the percentage of the annual sum concentrated in the ${peak} highest days.`,
    shift:
      "Subtract the median rank from the mean rank. Positive values move closer to rank 1.",
  };
  function choose(stat: typeof metric, label: string, unit?: string) {
    return (
      <button
        type="button"
        aria-pressed={stat === metric}
        onClick={() => update({ metric: stat })}
      >
        {label}
        {unit && <small>{unit}</small>}
      </button>
    );
  }
  return (
    <section className={s.summary} aria-labelledby="summary-title">
      <div aria-live="polite">
        <div className="eyebrow comparison-kicker">
          {year} · {measure}
        </div>
        <h2 id="summary-title">{title}</h2>
        <p>{interpretation[metric]}</p>
        {(left.mean - right.mean) * (left.median - right.median) < 0 && (
          <p>
            <strong>The order reverses between the mean and median.</strong>
          </p>
        )}
        {spec.weight === "population" &&
          (spec.cohort === "fixed" || year >= 2020) && (
            <p className={s.note}>
              Five counties lack population-weighted estimates for 2020–22,
              reducing this set from 3,059 to 3,054.
            </p>
          )}
        <p className={s.note}>
          Select a measure to compare. Rank 1 is highest among {n} counties. A
          tie shares the same rank.
        </p>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">{year} · PM₂.₅</th>
            {ids.map((id, i) => (
              <th scope="col" key={i}>
                {names[id] || id}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(["mean", "median", "peak"] as const).map((stat) => {
            const field = stat === "peak" ? key : stat;
            const rank =
              stat === "mean"
                ? "meanRank"
                : stat === "median"
                  ? "medianRank"
                  : "peakRank";
            const diff = Math.abs(left[field] - right[field]);
            const precision = diff > 0 && diff < 0.01 ? 4 : 2;
            return (
              <tr key={stat} data-active={stat === metric}>
                <th scope="row">
                  {choose(
                    stat,
                    stat === "peak"
                      ? `Top ${peak} days’ share`
                      : stat === "mean"
                        ? "Annual mean"
                        : "Median day",
                    stat !== "peak" ? "µg/m³" : undefined,
                  )}
                </th>
                {ids.map((id, i) => (
                  <td key={i}>
                    <b>
                      {rows[id][field].toFixed(precision)}
                      {stat === "peak" ? "%" : ""}
                    </b>
                    <small>Rank {rows[id][rank].toLocaleString("en-US")}</small>
                  </td>
                ))}
              </tr>
            );
          })}
          <tr data-active={metric === "shift"}>
            <th scope="row">
              {choose("shift", "Rank shift", "Mean to median")}
            </th>
            {ids.map((id, i) => (
              <td key={i}>
                {rows[id].shift > 0 ? "+" : ""}
                {rows[id].shift.toLocaleString("en-US")}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </section>
  );
}

const PAGE = 12;

function Peers({ spec, names, rows, update }: StudyProps) {
  const [page, setPage] = useState(0);
  const { a, b, peak, tolerance } = spec;
  const key = `peak${peak}` as const;
  const matches = useMemo(
    () => findPeers(rows, spec).filter((c) => c.reason === "match"),
    [rows, spec],
  );
  const last = Math.max(0, Math.ceil(matches.length / PAGE) - 1);
  const start = Math.min(last, page) * PAGE;
  return (
    <section className={s.peers} aria-labelledby="peers-title">
      <div className={s.sectionHead}>
        <h3 id="peers-title">Counties with a similar mean</h3>
        <Picker
          variant="inline"
          label="Mean within"
          value={tolerance}
          options={[0.05, 0.15, 0.5, 1].map((value) => ({
            value,
            label: "±" + value.toFixed(2) + " µg/m³",
          }))}
          onChange={(tolerance) => {
            setPage(0);
            update({ tolerance });
          }}
        />
      </div>
      <p className={s.note} aria-live="polite">
        <strong>
          {matches.length.toLocaleString("en-US")}{" "}
          {matches.length === 1 ? "match" : "matches"}
        </strong>{" "}
        for {names[a] || a} in {spec.year}, ordered by the largest difference in
        the top {peak} days’ share. Similar means alone do not establish
        comparability.
      </p>
      {matches.length === 0 ? (
        <p>Choose a wider range or a different reference county.</p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>County</th>
                <th>
                  Mean <small>µg/m³</small>
                </th>
                <th>
                  Gap <small>µg/m³</small>
                </th>
                <th>
                  Top {peak} <small>share</small>
                </th>
                <th>
                  Gap <small>points</small>
                </th>
                <th aria-label="Select county" />
              </tr>
            </thead>
            <tbody>
              {matches
                .slice(start, start + PAGE)
                .map(({ fips, row, distance, gap }) => (
                  <tr key={fips} data-active={fips === b}>
                    <th scope="row">{names[fips] || fips}</th>
                    <td>{row.mean.toFixed(2)}</td>
                    <td>{distance.toFixed(3)}</td>
                    <td>{row[key].toFixed(2)}%</td>
                    <td>{gap.toFixed(2)}</td>
                    <td>
                      <button
                        type="button"
                        aria-label={`Compare with ${names[fips] || fips}`}
                        aria-pressed={fips === b}
                        onClick={() => {
                          update({ b: fips });
                          document
                            .getElementById("comparison")
                            ?.scrollIntoView({ block: "start" });
                        }}
                      >
                        {fips === b ? (
                          <CheckIcon size={16} />
                        ) : (
                          <ArrowRightIcon size={16} />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {last > 0 && (
            <div className={s.paging}>
              <button
                type="button"
                disabled={page === 0}
                aria-label="Previous matches"
                onClick={() => setPage(page - 1)}
              >
                <ArrowLeftIcon size={16} />
              </button>
              <span aria-live="polite">
                {start + 1}–{Math.min(start + PAGE, matches.length)} of{" "}
                {matches.length}
              </span>
              <button
                type="button"
                disabled={page >= last}
                aria-label="Next matches"
                onClick={() => setPage(page + 1)}
              >
                <ArrowRightIcon size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function ExportActions(props: StudyProps) {
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");
  async function save() {
    setStatus("busy");
    const url = new URL(pathFor("compare", props.spec), location.origin).href;
    try {
      const { downloadStudy } = await import("./studyArchive");
      await downloadStudy(props, url);
      setStatus("idle");
    } catch (error) {
      console.error("Study archive failed", error);
      setStatus("error");
    }
  }
  return (
    <section className={s.actions}>
      <div>
        <h3>Reproduce this comparison</h3>
        <p className={s.note}>
          Daily data, all peer decisions, study settings, figure, checksums and
          a Python script for offline verification.
        </p>
        {status === "error" && (
          <p role="alert">
            Couldn’t prepare the archive. Check your connection and retry in a
            secure browser window.
          </p>
        )}
      </div>
      <button type="button" onClick={() => window.print()}>
        <PrinterIcon size={16} />
        Print
      </button>
      <button
        type="button"
        className={s.download}
        onClick={save}
        disabled={status === "busy"}
      >
        <DownloadSimpleIcon size={16} />
        {status === "busy" ? "Preparing…" : "Download ZIP"}
      </button>
    </section>
  );
}

export default function Compare(props: StudyProps) {
  const { spec, rows, names, dailyA, dailyB } = props;
  const { a, b, year, weight, cohort, peak } = spec;
  const days = makeDays(year);
  const missing = [a, b].filter((id) => !rows[id]);
  const identical = a === b;
  const ready =
    !missing.length &&
    !identical &&
    complete(dailyA, days) &&
    complete(dailyB, days);
  return (
    <div className={s.content} id="comparison">
      {identical || missing.length > 0 ? (
        <div className={s.message} role="status">
          <h3>
            {identical
              ? "Choose two different counties"
              : "Outside this cohort"}
          </h3>
          <p>
            {identical
              ? "Select a different second county or choose a peer below."
              : missing.map((id) => names[id] || id).join(" and ") +
                " cannot be compared with the selected coverage rules. Try a different year, weighting or cohort."}
          </p>
          <a href="/study/inclusion.csv" download>
            Download coverage by county
          </a>
        </div>
      ) : (
        <>
          <div className={s.printOnly}>
            US-SEER · {year} ·{" "}
            {weight === "county" ? "County mean" : "Population-weighted"} ·{" "}
            {cohort} cohort · {spec.version}
          </div>
          <Summary {...props} />
          {ready ? (
            <DailyProfiles {...props} />
          ) : (
            <p role="status">
              Daily data are unavailable or still loading. A complete year is
              required to draw the calendars and export the study.
            </p>
          )}
          <div className={s.printOnly}>
            CDC National Environmental Public Health Tracking Network · EPA
            Downscaler · 53mz-4zqd
          </div>
          {ready && <ExportActions {...props} />}
          {ready && <PeakSensitivity {...props} />}
        </>
      )}
      {rows[a] && (
        <Peers key={`${a}-${year}-${weight}-${cohort}-${peak}`} {...props} />
      )}
    </div>
  );
}

function PeakSensitivity({ spec, update, rows, names }: StudyProps) {
  return (
    <section className="surface papersection">
      <h3>How much do peak days change the mean?</h3>
      <p>
        Reduce only each county’s original top {spec.peak} modeled days by the
        selected percentage. The remaining dates stay fixed. This arithmetic
        exercise does not predict the effects of a policy or change the rankings
        above.
      </p>
      <Picker
        variant="inline"
        label="Peak-day reduction"
        value={spec.reduction}
        options={Array.from(
          new Set([0, 5, 10, 15, 20, 25, 50, 75, 100, spec.reduction]),
        )
          .sort((a, b) => a - b)
          .map((value) => ({ value, label: value + "%" }))}
        onChange={(reduction) => update({ reduction })}
      />
      <div className="scroll">
        <table aria-label="Peak-day sensitivity">
          <thead>
            <tr>
              <th>County</th>
              <th>Original mean</th>
              <th>Revised mean</th>
              <th>Difference · µg/m³</th>
            </tr>
          </thead>
          <tbody>
            {[spec.a, spec.b].map((id) => {
              const row = rows[id];
              const result = reducedMean(
                row.mean,
                row[`peak${spec.peak}`],
                spec.reduction,
              );
              return (
                <tr key={id}>
                  <td>{names[id]}</td>
                  <td>{row.mean.toFixed(2)}</td>
                  <td>{result.toFixed(2)}</td>
                  <td>{(result - row.mean).toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
