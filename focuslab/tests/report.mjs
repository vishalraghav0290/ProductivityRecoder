import test from "node:test";
import assert from "node:assert/strict";
import { report } from "../src/report.ts";
import { period, daily } from "../src/calendar.ts";
const today = "2026-12-17";
const habit = {
  name: "Read",
  start: "2026-12-15",
  plans: [{ from: "2026-12-15", days: daily }],
  checks: ["2026-12-15", "2026-12-16", "2026-12-18"],
};
const data = {
  habits: [habit, { ...habit, name: "Walk", end: "2026-12-16" }],
  journal: { [today]: { mood: 0, motivation: 5 } },
  settings: { photo: "private" },
};
test("limit a partial month to eligible dates and weight rates by opportunities", () => {
  const r = report(data, period(today, "Month"), today, "Month", true, "Maya");
  assert.deepEqual(r.summary, { done: 3, total: 4, rate: 75 });
  assert.equal(r.perfectDays, 2);
  assert.equal(r.daily.length, 17);
  assert.equal(r.daily.at(-1).mood, null);
  assert.equal(r.daily.at(-1).motivation, 5);
  assert.equal(r.daily[0].rate, null);
  assert.deepEqual(r.habits[0].unchecked, [today]);
  assert.deepEqual(r.habits[1].completed, ["2026-12-15"]);
  assert.equal(r.name, "Maya");
});
test("provide a minimal shareable dataset with no profile id, image or ratings", () => {
  const r = report(data, period(today, "Week"), today, "Week", false);
  assert.doesNotMatch(
    JSON.stringify(r),
    /ratingScale|mood|motivation|private|Maya|settings|2026-12-18/,
  );
  assert.equal(r.name, undefined);
});
test("a rest day has no percentage", () => {
  const r = report(data, ["2026-12-01"], today, "Day", true);
  assert.equal(r.summary.rate, null);
  assert.equal(r.trackedDays, 0);
  assert.deepEqual(r.habits, []);
});
