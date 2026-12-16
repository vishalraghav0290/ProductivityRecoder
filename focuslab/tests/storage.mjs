import test from "node:test";
import assert from "node:assert/strict";
import { load, persist, defaults } from "../src/storage.ts";

test("backgrounds migrate once and remain separate from frequent edits", () => {
  const values = new Map(),
    writes = [];
  const storage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => {
      values.set(k, v);
      writes.push([k, v.length]);
    },
    removeItem: (k) => values.delete(k),
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: storage,
    configurable: true,
  });
  const user = "one",
    today = "2026-12-17";
  const { id, data } = load(today, user);
  const photo = "data:image/jpeg;base64," + "a".repeat(150000);
  data.settings = { ...defaults, photo };
  storage.setItem(id, JSON.stringify(data));
  const migrated = load(today, user).data;
  persist(id, migrated);
  assert.equal(load(today, user).data.settings.photo, photo);
  writes.length = 0;
  migrated.habits[0].checks = [today];
  persist(id, migrated);
  assert.equal(writes.length, 1);
  assert.ok(writes[0][1] < 3000);
  assert.deepEqual(load(today, user).data.habits[0].checks, [today]);
  assert.equal(load(today, "two").data.settings.photo, "");
  const write = storage.setItem;
  storage.setItem = (k, v) => {
    if (k === id) throw Error("quota");
    write(k, v);
  };
  assert.throws(
    () => persist(id, { ...migrated, settings: defaults }),
    /quota/,
  );
  assert.equal(load(today, user).data.settings.photo, photo);
  storage.setItem = write;
  persist(id, { ...migrated, settings: defaults });
  assert.equal(load(today, user).data.settings.photo, "");
  delete globalThis.localStorage;
});
