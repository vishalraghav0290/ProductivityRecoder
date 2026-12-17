export type View = "Day" | "Week" | "Month";
export type Habit = {
  id: string;
  name: string;
  icon: number;
  start: string;
  end?: string;
  checks: string[];
  plans: { from: string; days: number[] }[];
};
export const daily = [1, 2, 3, 4, 5, 6, 0];
export const key = (d: Date) =>
  [
    d.getFullYear().toString().padStart(4, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const date = (s: string) => new Date(s + "T12:00:00");
export function shift(s: string, n: number) {
  const d = date(s);
  d.setDate(d.getDate() + n);
  return key(d);
}
export function move(s: string, v: View, n: number) {
  if (v !== "Month") return shift(s, n * (v === "Week" ? 7 : 1));
  const d = date(s);
  d.setMonth(d.getMonth() + n, 1);
  return key(d);
}
export function period(s: string, v: View) {
  const d = date(s);
  if (v === "Day") return [s];
  if (v === "Week") {
    const monday = shift(s, -daily.indexOf(d.getDay()));
    return daily.map((_, i) => shift(monday, i));
  }
  const length = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return Array.from({ length }, (_, i) => shift(s.slice(0, 8) + "01", i));
}
export function scheduled(h: Habit, s: string) {
  const plan = h.plans.findLast((p) => p.from <= s);
  return (
    s >= h.start &&
    (!h.end || s < h.end) &&
    !!plan?.days.includes(date(s).getDay())
  );
}
export function stats(habits: Habit[], dates: string[], today: string) {
  let done = 0,
    total = 0;
  for (const s of dates)
    if (s <= today)
      for (const h of habits)
        if (scheduled(h, s)) {
          total++;
          if (h.checks.includes(s)) done++;
        }
  return { done, total, rate: total ? Math.round((done / total) * 100) : null };
}
export function buckets(days: string[], v: View) {
  if (v !== "Month") return days.map((d) => [d]);
  const weeks: string[][] = [];
  for (const d of days) {
    if (!weeks.length || date(d).getDay() === 1) weeks.push([]);
    weeks[weeks.length - 1].push(d);
  }
  return weeks;
}
