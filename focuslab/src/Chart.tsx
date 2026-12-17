import { buckets, date, stats, type Habit, type View } from "./calendar";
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
  const { done, total, rate } = stats(habits, days, today);
  const points =
    view === "Day"
      ? habits
          .filter((h) => stats([h], days, today).total)
          .map((h) => ({ label: h.name, ...stats([h], days, today) }))
      : buckets(days, view).map((group) => ({
          label:
            view === "Week"
              ? weekday(group[0])
              : group
                  .map((s) => date(s).getDate())
                  .filter((_, i) => !i || i === group.length - 1)
                  .join("–"),
          ...stats(habits, group, today),
        }));
  return (
    <section className="panel chart">
      <h2>
        {view === "Month" ? "Weekly" : view === "Day" ? "Habit" : "Daily"}{" "}
        progress
      </h2>
      <div className="metric">
        <strong>{rate === null ? "—" : rate + "%"}</strong>
        <span>
          {done} of {total} completed
        </span>
      </div>
      {view === "Day" ? (
        <div className="breakdown">
          {points.map((p, i) => (
            <div key={i}>
              {p.label}
              <b>{p.done ? "Done" : "Open"}</b>
            </div>
          ))}
          {!total && "Nothing scheduled."}
        </div>
      ) : (
        <div className="plot">
          {points.map((p) => (
            <div
              key={p.label}
              tabIndex={0}
              className="bar"
              aria-label={p.label + ": " + p.done + " of " + p.total}
            >
              <div className="track">
                <i style={{ height: (p.rate ?? 0) + "%" }} />
                <small>{p.total ? p.done + "/" + p.total : "—"}</small>
              </div>
              {p.label}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
