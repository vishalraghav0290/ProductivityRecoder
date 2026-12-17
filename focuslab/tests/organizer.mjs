import test from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  cleanNote,
  selectLine,
  schedule,
  detach,
  localTime,
} from "../src/organizer.ts";
import { load, persist, defaults, savedTheme } from "../src/storage.ts";
import { report } from "../src/report.ts";

test("a checklist permits multiple selections and a choice only one", () => {
  const n = {
    title: "Test",
    format: "Checklist",
    lines: [blank("A"), blank(), blank("B")],
  };
  const two = selectLine(selectLine(n, 2), 0);
  assert.deepEqual(
    cleanNote(two).lines.map((l) => l.checked),
    [true, true],
  );
  const choice = cleanNote({ ...two, format: "Choice" });
  assert.deepEqual(
    choice.lines.map((l) => l.checked),
    [true, false],
  );
  assert.deepEqual(
    selectLine(choice, 1).lines.map((l) => l.checked),
    [false, true],
  );
  assert.equal(n.lines[0].checked, false);
});
test("reminders use local dates across New Year, including due and completed", () => {
  const now = +new Date(2026, 11, 31, 22, 30);
  const byHour = (h) => ({ due: now + h * 3600000 });
  const values = [
    byHour(2),
    byHour(0),
    byHour(-1),
    byHour(30),
    byHour(1),
    { ...byHour(-3), completed: now },
  ];
  const groups = schedule(values, now);
  assert.deepEqual(groups["Due now"], [values[2], values[1]]);
  assert.deepEqual(groups.Today, [values[4]]);
  assert.deepEqual(groups.Tomorrow, [values[0]]);
  assert.deepEqual(groups.Later, [values[3]]);
  assert.deepEqual(groups.Completed, [values[5]]);
  assert.equal(localTime(values[0].due), "2027-01-01T00:30");
});
test("deleting a linked note preserves the alarm", () => {
  const reminders = [{ title: "Call", noteId: "n", due: 123 }];
  const result = detach(reminders, "n");
  assert.equal(result[0].due, 123);
  assert.equal(result[0].noteId, undefined);
  assert.equal(reminders[0].noteId, "n");
});
test("old profiles upgrade, organizer entries stay private to a profile and out of exports", () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };
  const today = "2026-12-17";
  store.set(
    "habitweft.v1.test",
    JSON.stringify({ habits: [], settings: defaults, journal: {} }),
  );
  const { data, id } = load(today, "test");
  assert.deepEqual(data.notes, []);
  assert.deepEqual(data.reminders, []);
  data.notes.push({ title: "Private plan" });
  data.reminders.push({ title: "Private call" });
  persist(id, data);
  assert.equal(load(today, "test").data.notes[0].title, "Private plan");
  assert.deepEqual(load(today, "other").data.reminders, []);
  assert.doesNotMatch(
    JSON.stringify(report(data, [today], today, "Day", true)),
    /Private/,
  );
  delete globalThis.localStorage;
});
import { calendarEvent } from "../src/event.ts";
test("calendar downloads preserve the instant, escape labels and exclude note content", () => {
  const text = calendarEvent({
    id: "abc",
    title: "Check, now;\n" + "पढ़ना ".repeat(20),
    noteId: "private",
    due: Date.UTC(2026, 11, 17, 17, 0),
  });
  assert.ok(text.includes("DTSTART:20261217T170000Z"));
  assert.ok(text.includes("SUMMARY:Check\\, now\\;\\n"));
  assert.ok(text.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  assert.ok(text.includes("BEGIN:VALARM"));
  assert.ok(!text.includes("private"));
});

test("the welcome screen follows each profile's appearance without rewriting it", () => {
  const storage = new Map([
    ["habitweft.v1.night", JSON.stringify({ settings: { theme: "Dark" } })],
    ["habitweft.v1.day", JSON.stringify({ settings: { theme: "Light" } })],
    ["habitweft.v1.old", "{}"],
    ["habitweft.v1.broken", "{"],
  ]);
  globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null };
  try {
    assert.equal(savedTheme("night"), "Dark");
    assert.equal(savedTheme("day"), "Light");
    for (const user of ["old", "new", "broken"])
      assert.equal(savedTheme(user), "System");
  } finally {
    delete globalThis.localStorage;
  }
});
