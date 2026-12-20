export type View = "Day" | "Week" | "Month";
export type Plan = { from: string; days: number[]; weekly?: number };
export type Habit = {
  id: string;
  name: string;
  icon: number;
  start: string;
  end?: string;
  checks: string[];
  plans: Plan[];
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
export function planAt(h: Habit, s: string) {
  if (s < h.start || (h.end && s >= h.end)) return;
  return h.plans.findLast((p) => p.from <= s);
}
export function scheduled(h: Habit, s: string) {
  const plan = planAt(h, s);
  return !!plan && (!!plan.weekly || plan.days.includes(date(s).getDay()));
}

export function changeSchedule(
  h: Habit,
  today: string,
  days: number[],
  weekly?: number,
) {
  const current = h.plans.at(-1);
  if (
    current?.weekly === weekly &&
    (weekly ||
      (current?.days.length === days.length &&
        days.every((d) => current.days.includes(d))))
  )
    return h.plans;

  // A weekly goal replaces this week's schedule so earlier checks count once.
  const monday = period(today, "Week")[0];
  const from = weekly ? (h.start > monday ? h.start : monday) : today;
  return [
    ...h.plans.filter((p) => p.from < from),
    { from, days: weekly ? daily : days, weekly },
  ];
}

// A target change adjusts this week's goal, preserving earlier check-ins.
// A switch to fixed weekdays or an archive ends the flexible part of the week.
export function weeklyGoal(h: Habit, s: string, today: string) {
  const week = period(s, "Week");
  const active = week.filter((d) => d <= today && planAt(h, d)?.weekly);
  if (!active.length) return;
  const last = active.at(-1)!;
  const target = planAt(h, last)!.weekly!;
  const checks = active.filter((d) => h.checks.includes(d));
  const done = Math.min(target, checks.length);
  const end = week[6];
  const through = end > today ? today : end;
  return {
    monday: week[0],
    end,
    target,
    done,
    credited: checks.slice(0, target),
    extra: checks.slice(target),
    remaining: last === through && (!h.end || h.end > end) ? target - done : 0,
  };
}
export function stats(
  habits: Habit[],
  dates: string[],
  today: string,
  view: View = dates.length === 1 ? "Day" : "Week",
) {
  let done = 0,
    total = 0;
  const groups = buckets(dates, "Month");
  for (const h of habits) {
    for (const group of groups) {
      let flexible = false;
      for (const s of group) {
        if (s > today) continue;
        const plan = planAt(h, s);
        if (!plan) continue;
        if (plan.weekly) {
          if (view !== "Day") flexible = true;
          else if (h.checks.includes(s)) {
            done++;
            total++;
          }
        } else if (plan.days.includes(date(s).getDay())) {
          total++;
          if (h.checks.includes(s)) done++;
        }
      }
      if (!flexible) continue;
      const goal = weeklyGoal(h, group[0], today)!;
      // Count an earned check on its actual date. Only the portion containing
      // Sunday owns open slots, so a month boundary never doubles the quota.
      const credit = goal.credited.filter((d) => group.includes(d)).length;
      done += credit;
      total += credit + (group.includes(goal.end) ? goal.remaining : 0);
    }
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
