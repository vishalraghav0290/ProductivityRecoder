import {
  stats,
  scheduled,
  planAt,
  weeklyGoal,
  buckets,
  type View,
} from "./calendar.ts";
import type { Data } from "./storage";

// One definition of an opportunity across the screen, PDF and structured download.
export function report(
  data: Data,
  days: string[],
  today: string,
  view: View,
  includeRatings: boolean,
  name?: string,
) {
  const { habits, journal } = data;
  const dates = days.filter((s) => s <= today);
  const rows = habits.filter(
    (h) => h.start <= dates.at(-1)! && (!h.end || h.end > dates[0]),
  );
  const daily = dates.map((date) => ({
    date,
    ...stats(rows, [date], today),
    ...(includeRatings
      ? {
          mood: journal[date]?.mood || null,
          motivation: journal[date]?.motivation || null,
        }
      : {}),
  }));
  return {
    view,
    from: days[0],
    through: dates.at(-1)!,
    periodEnd: days.at(-1)!,
    name,
    summary: stats(rows, days, today, view),
    perfectDays: daily.filter((d) => d.rate === 100).length,
    trackedDays: daily.filter((d) => d.total > 0).length,
    ...(includeRatings ? { ratingScale: "1 to 5, null for unrecorded" } : {}),
    habits: rows.map((h) => {
      const scheduledDates = dates.filter((d) => scheduled(h, d));
      const goals = buckets(dates, "Month").flatMap((week) => {
        if (!week.some((d) => planAt(h, d)?.weekly)) return [];
        const goal = weeklyGoal(h, week[0], today)!;
        return [
          {
            monday: goal.monday,
            target: goal.target,
            credited: goal.credited.filter((d) => week.includes(d)),
            extra: goal.extra.filter((d) => week.includes(d)),
            ...(view !== "Day" && days.includes(goal.end)
              ? { remaining: goal.remaining }
              : {}),
          },
        ];
      });
      return {
        ...(goals.length ? { weeklyGoals: goals } : {}),
        name: h.name,
        ...stats([h], days, today, view),
        completed: scheduledDates.filter((d) => h.checks.includes(d)),
        unchecked: scheduledDates.filter(
          (d) => !planAt(h, d)?.weekly && !h.checks.includes(d),
        ),
      };
    }),
    daily,
  };
}
export type Report = ReturnType<typeof report>;
