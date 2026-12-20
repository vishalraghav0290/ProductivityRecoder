import test from "node:test";
import assert from "node:assert/strict";
import {
  stats,
  changeSchedule,
  daily,
  period,
  scheduled,
  weeklyGoal,
} from "../src/calendar.ts";
import { create } from "../src/storage.ts";
import { report } from "../src/report.ts";

const monday = "2026-12-14";
const week = period(monday, "Week");
const sunday = week[6];
const flexible = (...checks) => ({
  ...create("Walk", 1, monday, daily, 3),
  checks,
});
test("any three distinct days, no daily penalties, undo and Monday reset", () => {
  const h = flexible(week[1], week[1], week[4], week[6]);
  assert.ok(week.every((d) => scheduled(h, d)));
  assert.deepEqual(stats([h], week, week[0]), { done: 0, total: 3, rate: 0 });
  assert.deepEqual(stats([h], week, week[4]), { done: 2, total: 3, rate: 67 });
  assert.deepEqual(stats([h], week, sunday), { done: 3, total: 3, rate: 100 });
  assert.equal(stats([h], [week[2]], sunday).rate, null);
  assert.equal(stats([h], [week[1]], sunday).rate, 100);
  h.checks.pop();
  assert.equal(stats([h], week, sunday).done, 2);
  assert.deepEqual(stats([h], period("2026-12-21", "Week"), "2026-12-21"), {
    done: 0,
    total: 3,
    rate: 0,
  });
});
test("fourth day remains in history but never cancels another habit's miss", () => {
  const h = flexible(...week.slice(0, 4));
  const fixed = create("Water", 0, monday, [1]);
  const data = { habits: [h, fixed], journal: {} };
  const r = report(data, week, week[4], "Week", false);
  assert.deepEqual(r.summary, { done: 3, total: 4, rate: 75 });
  assert.deepEqual(r.habits[0].unchecked, []);
  assert.equal(r.habits[0].completed.length, 4);
  assert.deepEqual(r.habits[0].weeklyGoals[0].extra, [week[3]]);
  assert.equal(r.daily[4].total, 0);
  h.checks.splice(1, 1);
  assert.equal(stats([h], week, sunday).rate, 100);
});
test("one target for a week across two months and years", () => {
  const h = { ...flexible("2026-12-31", "2027-01-03"), start: "2026-12-28" };
  const [dec, jan] = ["2026-12-30", "2027-01-01"].map((d) =>
    stats([h], period(d, "Month"), "2027-01-03", "Month"),
  );
  assert.deepEqual(dec, { done: 1, total: 1, rate: 100 });
  assert.deepEqual(jan, { done: 1, total: 2, rate: 50 });
  assert.equal(stats([h], period("2026-12-31", "Week"), "2027-01-03").rate, 67);
});
test("fixed and flexible plans can coexist without losing past history", () => {
  const h = flexible(week[0], week[2], week[3]);
  h.plans.unshift({ from: monday, days: [1, 2] });
  h.plans[1].from = week[2];
  assert.deepEqual(stats([h], week, sunday), { done: 3, total: 5, rate: 60 });
  h.plans.push({ from: week[4], days: daily, weekly: 2 });
  assert.equal(weeklyGoal(h, week[0], sunday).done, 2);
  assert.equal(stats([h], week, sunday).total, 4);
  h.plans.push({ from: sunday, days: [0] });
  assert.equal(stats([h], week, sunday).total, 5);
  assert.equal(stats([{ ...h, end: week[3] }], week, sunday).total, 3);
});
test("converting to any days includes this week’s checks and preserves past weeks", () => {
  const start = "2026-12-07";
  const h = {
    ...create("Walk", 1, start, [1, 3, 5]),
    checks: [start, week[0], week[2], week[4]],
  };
  const previous = period(start, "Week");
  const before = stats([h], previous, sunday);
  h.plans = changeSchedule(h, sunday, [1, 3, 5], 3);
  assert.deepEqual(stats([h], previous, sunday), before);
  assert.deepEqual(stats([h], week, sunday), { done: 3, total: 3, rate: 100 });
  assert.equal(scheduled(h, week[1]), true);
  assert.equal(changeSchedule(h, sunday, daily, 3), h.plans);
  h.plans = changeSchedule(h, sunday, daily, 5);
  assert.equal(h.plans.length, 2);
  assert.equal(stats([h], week, sunday).rate, 60);
  h.plans = changeSchedule(h, sunday, [0]);
  assert.equal(stats([h], week, sunday).total, 4);
  assert.equal(scheduled(h, "2026-12-21"), false);
});

test("one to seven days, with a midweek start and no future credit", () => {
  for (let target = 1; target <= 7; target++) {
    const h = { ...flexible(...week), start: week[2] };
    h.plans = changeSchedule(
      { ...h, plans: [{ from: h.start, days: daily }] },
      week[4],
      daily,
      target,
    );
    assert.equal(h.plans[0].from, week[2]);
    assert.equal(scheduled(h, week[1]), false);
    const result = stats([h], week, week[4]);
    assert.equal(result.total, target);
    assert.equal(result.done, Math.min(3, target));
    const r = report(
      { habits: [h], journal: {} },
      week,
      week[4],
      "Week",
      false,
    );
    assert.deepEqual(r.summary, result);
    assert.deepEqual(r.habits[0].completed, week.slice(2, 5));
  }
});
