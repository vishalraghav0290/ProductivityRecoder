import test from "node:test";
import assert from "node:assert/strict";
import { shift, period, move, stats, buckets, daily } from "../src/calendar.ts";
test("local dates and DST", () => {
  assert.equal(shift("2024-03-10", 1), "2024-03-11");
  assert.equal(shift("2024-11-03", 1), "2024-11-04");
  assert.equal(period("2026-01-01", "Week")[0], "2025-12-29");
  assert.equal(move("2024-01-31", "Month", 1), "2024-02-01");
});
test("calendar weeks cover each day exactly once", () => {
  const days = period("2024-02-01", "Month");
  assert.equal(days.length, 29);
  assert.deepEqual(buckets(days, "Month").flat(), days);
});
const h = {
  start: "2026-12-14",
  plans: [
    { from: "2026-12-14", days: daily },
    { from: "2026-12-16", days: [4] },
  ],
  checks: ["2026-12-14", "2026-12-17"],
};
const days = period("2026-12-17", "Month");
test("future, rest and pre-start dates excluded, past plans preserved", () => {
  assert.deepEqual(stats([h], days, "2026-12-16"), {
    done: 1,
    total: 2,
    rate: 50,
  });
  assert.equal(stats([h], days, "2026-12-17").rate, 67);
  assert.equal(
    stats([{ ...h, end: "2026-12-15" }], days, "2026-12-17").rate,
    100,
  );
  assert.equal(stats([h], ["2026-12-16"], "2026-12-17").rate, null);
});
