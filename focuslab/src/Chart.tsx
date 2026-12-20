import { useState } from "react";
import {
  date,
  buckets,
  stats,
  planAt,
  type Habit,
  type View,
} from "./calendar";
export const weekday = (s: string) =>
  date(s).toLocaleString("en-US", { weekday: "short" });
export function Chart({
  habits,
  days,
  today,
  view,
}: {
  habits: Habit[];
  days: string[];
  today: string;
  view: View;
}) {
  const [hover, focus] = useState<string>();
  const [weekly, group] = useState(false);
  const byWeek = weekly && view === "Month";
  const groups = buckets(days, byWeek ? "Month" : "Week");
  const points = groups.map((g, i) => {
    const first = g[0],
      last = g.at(-1)!;
    const stat = stats(habits, g, today, byWeek ? "Month" : "Day");
    const label =
      view === "Week"
        ? weekday(first)
        : date(first).getDate() +
          (last === first ? "" : "–" + date(last).getDate());
    return {
      ...stat,
      first,
      label,
      x: (100 * (i + 0.5)) / groups.length,
      y: 100 - (stat.rate ?? 0),
    };
  });
  const active = points.find((p) => p.first === hover && p.total);
  const lines = points
    .reduce<(typeof points)[]>(
      (paths, p) => {
        if (p.rate === null) paths.push([]);
        else paths.at(-1)!.push(p);
        return paths;
      },
      [[]],
    )
    .filter((g) => g.length);
  const day = points[0];
  const flexible = habits.some((h) =>
    days.some((d) => d <= today && planAt(h, d)?.weekly),
  );
  if (view === "Day")
    return (
      <section className="panel chart dayChart">
        <h2>Daily progress</h2>
        <p>
          {day.total
            ? day.done + " of " + day.total + " completed"
            : flexible
              ? "No fixed tasks today. Check in on any weekly goal."
              : "Nothing scheduled for this date."}
        </p>
        {flexible && day.total > 0 && (
          <p>Unmarked flexible days don’t count as misses.</p>
        )}
        <progress value={day.done} max={day.total || 1} />
        {day.total > day.done && (
          <p>
            Remaining ·{" "}
            {habits
              .filter(
                (h) =>
                  stats([h], days, today).total && !h.checks.includes(days[0]),
              )
              .map((h) => h.name)
              .join(", ")}
          </p>
        )}
      </section>
    );
  return (
    <section className="panel chart">
      <div className="chartTop">
        <h2>Progress</h2>
        <span>
          {active
            ? active.label +
              " · " +
              active.done +
              "/" +
              active.total +
              " · " +
              active.rate +
              "%"
            : ""}
        </span>
        {view === "Month" && (
          <select
            aria-label="Chart interval"
            value={byWeek ? "Weekly" : "Daily"}
            onChange={(e) => group(e.target.value === "Weekly")}
          >
            <option>Daily</option>
            <option>Weekly</option>
          </select>
        )}
      </div>
      <div className="plot" onPointerLeave={() => focus(undefined)}>
        {[0, 50, 100].map((n) => (
          <div key={n} className="axis" style={{ bottom: n + "%" }}>
            <span>{n}%</span>
          </div>
        ))}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".24" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".025" />
            </linearGradient>
          </defs>
          {lines.map((g) => {
            const path = "M" + g.map((p) => p.x + "," + p.y).join(" L");
            return (
              <g key={g[0].first}>
                <path d={path + " V100 H" + g[0].x + " Z"} fill="url(#fill)" />
                <path
                  d={path}
                  vectorEffect="non-scaling-stroke"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  fill="none"
                />
              </g>
            );
          })}
        </svg>
        {points.map((p, i) => (
          <div
            key={p.first}
            className="point"
            role="img"
            aria-label={
              p.label + " " + (p.total ? p.done + " of " + p.total : "No data")
            }
            tabIndex={p.total ? 0 : undefined}
            onPointerEnter={() => focus(p.first)}
            onFocus={() => focus(p.first)}
            onBlur={() => focus(undefined)}
          >
            {p.total > 0 && <i style={{ top: p.y + "%" }} />}
            <span className={i % 5 !== 0 && points.length > 7 ? "minor" : ""}>
              {p.label}
            </span>
          </div>
        ))}
        {!lines.length && (
          <span className="empty">
            {flexible
              ? "Check in on any day to start the chart"
              : "No scheduled habits in this period"}
          </span>
        )}
      </div>
      {flexible && (
        <p className="goalHint">
          {byWeek
            ? "Flexible goals reset Monday. Unfilled slots count in the month containing Sunday."
            : "Daily points include flexible habits only on checked days. Weekly credit stops at the goal."}
        </p>
      )}
    </section>
  );
}
