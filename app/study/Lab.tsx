import Skeleton from "./Skeleton";
import { AnimatedBackground } from "../motion-primitives/animated-background";
import Link from "next/link";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { fmt, pathFor, revised, type StudyProps } from "./core";
import { useData } from "./data";
import Validation from "./Validation";

type Result = {
  year: number;
  n: number;
  meanGroup: number;
  medianGroup: number;
  outside: number;
  pct: number;
  spearman: number;
  medianAbsGap: number;
  medianAbsShift: number;
  maxAbsShift: number;
};
type Analysis = {
  cutoff: number;
  weight: string;
  cohort: string;
  average: number;
  years: Result[];
};
export type Release = {
  version: string;
  primary: Analysis;
  sensitivities: Analysis[];
  coverage: Record<
    "county" | "population",
    { annual: Record<number, number>; fixed: number }
  > & {
    partial: string[];
    withoutPolygon: string[];
    withoutName: string[];
    missingPopulation: string[];
    missingPopulationDays: number;
  };
  source: { url: string; rows: number; sha256: string; accessed: string };
};

export default function Lab({
  spec,
  update,
  rows,
  names,
  cutoff,
}: StudyProps & { cutoff: number }) {
  const { data, error } = useData<Release>("/study/release.json");
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <Skeleton kind="lab" />;
  const run = data.sensitivities.find(
    (s) =>
      s.cohort === spec.cohort &&
      s.cutoff === cutoff &&
      s.weight === spec.weight,
  );
  const now = run?.years.find((y) => y.year === spec.year);
  if (
    !run ||
    !now ||
    data.version !== spec.version ||
    now.n !== Object.keys(rows).length
  )
    return (
      <p role="alert">
        Study files disagree. Reopen this release after a refresh.
      </p>
    );
  const boundary = Math.ceil((now.n * cutoff) / 100);
  const outside = Object.entries(rows)
    .filter(([, r]) => r.meanRank <= boundary && r.medianRank > boundary)
    .sort((a, b) => a[1].shift - b[1].shift);
  if (outside.length !== now.outside)
    return (
      <p role="alert">
        Rank counts differ from this release. Please reload the study.
      </p>
    );
  return (
    <div className="stack">
      <section className="surface papersection">
        <div className="eyebrow">01 / County rankings</div>
        <div className="result">
          <div>
            <h2>Which counties leave the top {cutoff}%?</h2>
            <div className="stat">{now.pct.toFixed(2)}%</div>
            <p>
              In {now.year},{" "}
              <b>
                {now.outside} of {now.meanGroup}
              </b>{" "}
              counties in the top {cutoff}% by annual mean fell outside that
              group when ranked by median daily PM₂.₅.
            </p>
            <p>
              The five-year average was <b>{run.average.toFixed(2)}%</b>, giving
              each year equal weight.
            </p>
          </div>
          <div className="bars">
            <div className="eyebrow">
              Share leaving the top {cutoff}% each year
            </div>
            <AnimatedBackground value={String(now.year)}>
              {run.years.map((y) => (
                <button
                  data-id={String(y.year)}
                  key={y.year}
                  aria-pressed={y.year === now.year}
                  onClick={() => update({ year: y.year })}
                >
                  <span>{y.year}</span>
                  <i>
                    <span style={{ width: y.pct + "%" }} />
                  </i>
                  <b>{y.pct.toFixed(1)}%</b>
                </button>
              ))}
            </AnimatedBackground>
          </div>
        </div>
        <div className="facts">
          <div>
            <small>Eligible counties</small>
            <b>{fmt(now.n)}</b>
          </div>
          <div>
            <small>Rank correlation (Spearman)</small>
            <b>{now.spearman.toFixed(3)}</b>
          </div>
          <div>
            <small>Typical rank change (median absolute)</small>
            <b>{fmt(now.medianAbsShift)}</b>
          </div>
          <div>
            <small>Median gap between mean and median (absolute)</small>
            <b>{now.medianAbsGap.toFixed(2)} µg/m³</b>
          </div>
        </div>
        <p className="note">
          The mean captures the contribution of every day, including peaks. The
          median describes the middle day when sorted by concentration. A large
          rank change can occur even with a small concentration difference.
        </p>
        <details>
          <summary>
            Inspect all {outside.length} counties that left the group
          </summary>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>County</th>
                  <th>Mean · µg/m³</th>
                  <th>Median · µg/m³</th>
                  <th>Ranks</th>
                  <th>Top {spec.peak} days</th>
                </tr>
              </thead>
              <tbody>
                {outside.map(([id, r]) => (
                  <tr key={id}>
                    <td>
                      <Link
                        prefetch={false}
                        href={pathFor("compare", revised(spec, { a: id }))}
                      >
                        {names[id]} <ArrowUpRightIcon size={13} aria-hidden />
                      </Link>
                    </td>
                    <td>{r.mean.toFixed(2)}</td>
                    <td>{r.median.toFixed(2)}</td>
                    <td>
                      {r.meanRank} → {r.medianRank}
                    </td>
                    <td>{r[`peak${spec.peak}`].toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        <Link
          href={pathFor("map", { ...spec, metric: "shift" })}
          className="action"
          prefetch={false}
        >
          Map rank changes
          <ArrowUpRightIcon size={15} />
        </Link>
      </section>
      <section className="surface papersection">
        <div className="eyebrow">02 / Sensitivity analysis</div>
        <h2>How much do the study settings change the result?</h2>
        <p>
          Five-year average share leaving the group under all twelve
          specifications. The primary analysis used county means, a fixed set
          and the highest tenth. Select a value to inspect that analysis.
        </p>
        <div className="scroll">
          <table className="sensitivity">
            <thead>
              <tr>
                <th>Daily estimate</th>
                <th>County set</th>
                {[5, 10, 20].map((c) => (
                  <th key={c}>Top {c}%</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(["county", "population"] as const).flatMap((weight) =>
                (["fixed", "annual"] as const).map((cohort) => (
                  <tr key={weight + cohort}>
                    <td>
                      {weight === "county"
                        ? "County mean"
                        : "Population weighted"}
                    </td>
                    <td>
                      {cohort === "fixed" ? "All five years" : "Selected year"}
                    </td>
                    {[5, 10, 20].map((c) => (
                      <td key={c}>
                        <Link
                          prefetch={false}
                          aria-current={
                            c === cutoff &&
                            weight === spec.weight &&
                            cohort === spec.cohort
                              ? "true"
                              : undefined
                          }
                          href={pathFor(
                            "lab",
                            { ...spec, weight, cohort },
                            { cutoff: String(c) },
                          )}
                        >
                          {data.sensitivities
                            .find(
                              (s) =>
                                s.cohort === cohort &&
                                s.cutoff === c &&
                                s.weight === weight,
                            )
                            ?.average.toFixed(2)}
                          %
                        </Link>
                      </td>
                    ))}
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
        <p className="note">
          These are descriptive summaries of the available predictions. The
          range across settings is a sensitivity check, not a confidence
          interval. Cutoffs do not represent health or regulatory limits.
        </p>
        <div className="actions">
          <a className="primary" href="/study/reproduce.zip" download>
            <DownloadSimpleIcon size={16} />
            Reproduce the study
          </a>
          <a href="/study/results.csv" download>
            All estimates (CSV)
          </a>
          <a href="/study/protocol.md">Dated protocol</a>
        </div>
      </section>
      <Validation year={spec.year} />
    </div>
  );
}
