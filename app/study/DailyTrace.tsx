import Skeleton from "./Skeleton";
import { useId, useMemo, useState } from "react";

const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export default function DailyTrace({
  values,
  year,
}: {
  values: number[];
  year: number;
}) {
  const [inspected, setInspected] = useState<number | null>(null);
  const gradient = useId();
  const { peak, points, maximum } = useMemo(() => {
    const maximum = Math.max(...values);
    const points = values
      .map((v, i) =>
        [
          ((i * 300) / (values.length - 1)).toFixed(2),
          (76 - (v / (maximum || 1)) * 72).toFixed(2),
        ].join(","),
      )
      .join(" ");
    return { peak: values.indexOf(maximum), points, maximum };
  }, [values]);
  if (!values.length) return <Skeleton kind="chart" />;
  const index = inspected ?? peak;
  const day = date.format(Date.UTC(year, 0, index + 1));
  const value = values[index].toFixed(2);
  const x = (300 * index) / (values.length - 1),
    y = 76 - (values[index] / (maximum || 1)) * 72;
  return (
    <div className="spark">
      <small>Daily PM₂.₅ · µg/m³</small>
      <small>{values.length} days</small>
      <div className="trace-chart">
        <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="var(--accent)" stopOpacity=".35" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity=".04" />
            </linearGradient>
          </defs>
          {[4, 40, 76].map((y) => (
            <line
              key={y}
              y1={y}
              y2={y}
              x1={0}
              x2={300}
              stroke="var(--line)"
              strokeDasharray="2 4"
            />
          ))}
          <polygon
            points={"0,76 " + points + " 300,76"}
            fill={"url(#" + gradient + ")"}
          />
          <polyline
            points={points}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.4"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={x}
            x2={x}
            y1={0}
            y2={76}
            stroke="var(--muted)"
            strokeDasharray="2 3"
          />
          <circle
            cx={x}
            cy={y}
            r="2.6"
            fill="var(--accent)"
            stroke="var(--bg)"
            strokeWidth="1.2"
          />
        </svg>
        <input
          type="range"
          min={0}
          max={values.length - 1}
          value={index}
          aria-label="Inspect daily PM₂.₅"
          aria-valuetext={day + ", " + value + " micrograms per cubic meter"}
          onChange={(e) => setInspected(Number(e.target.value))}
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return;
            const rect = e.currentTarget.getBoundingClientRect();
            setInspected(
              Math.round(
                Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) *
                  (values.length - 1),
              ),
            );
          }}
          onPointerLeave={(e) => {
            if (
              e.pointerType === "mouse" &&
              !e.currentTarget.matches(":focus-visible")
            )
              setInspected(null);
          }}
          onBlur={() => setInspected(null)}
        />
      </div>
      <small>Jan</small>
      <span className="trace-readout">
        {index === peak ? "Peak · " : ""}
        {day}
        <b>{value}</b>
      </span>
      <small>Dec</small>
    </div>
  );
}
