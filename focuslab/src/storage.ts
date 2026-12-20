import type { Note, Reminder } from "./organizer";
import { daily, key, date, type Habit } from "./calendar.ts";
export type Settings = {
  accent: string;
  theme: string;
  size: string;
  radius: number;
  photo: string;
  glass: boolean;
};
export type Data = {
  notes: Note[];
  reminders: Reminder[];
  habits: Habit[];
  journal: Record<string, { mood: number; motivation: number }>;
  settings: Settings;
  imported?: string;
};
export const defaults: Settings = {
  accent: "#29825e",
  theme: "System",
  size: "Regular",
  radius: 16,
  photo: "",
  glass: true,
};
export function create(
  name: string,
  icon: number,
  start: string,
  days = daily,
  weekly?: number,
): Habit {
  return {
    id: crypto.randomUUID(),
    name,
    icon,
    start,
    plans: [{ from: start, days: weekly ? daily : days, weekly }],
    checks: [],
  };
}
export function savedTheme(user: string) {
  try {
    const settings = JSON.parse(
      localStorage.getItem("habitweft.v1." + user) ?? "null",
    )?.settings;
    if (settings?.theme === "Light" || settings?.theme === "Dark")
      return settings.theme;
  } catch {
    // The entry screen handles an unreadable profile when the user opens it.
  }
  return defaults.theme;
}
export function load(today: string, user: string) {
  const id = "habitweft.v1." + user;
  const saved = localStorage.getItem(id);
  const old = localStorage.getItem("habitTracker_habits_" + user);
  const data: Data = saved
    ? JSON.parse(saved)
    : {
        habits: old
          ? []
          : [
              "Drink water",
              "Morning walk",
              "Read 20 pages",
              "Deep work",
              "Meditate",
              "Write journal",
            ].map((n, i) => create(n, i, today)),
        notes: [],
        reminders: [],
        journal: {},
        settings: defaults,
      };
  data.notes ??= [];
  data.reminders ??= [];
  data.settings = { ...defaults, ...data.settings };
  data.settings.photo ||= localStorage.getItem(id + ".background") ?? "";
  return { id, data, legacy: !!old, user };
}
// Avoid encoding and rewriting a full-size image on every check-in.
// Older profiles keep their inline image until the first successful write.
export function persist(id: string, next: Data) {
  const backgroundKey = id + ".background";
  const { photo, ...settings } = next.settings;
  const previous = localStorage.getItem(backgroundKey);
  const compact = JSON.stringify({
    ...next,
    settings: { ...settings, photo: "" },
  });
  if ((previous ?? "") === photo) {
    localStorage.setItem(id, compact);
    return;
  }
  if (photo) {
    try {
      localStorage.setItem(backgroundKey, photo);
    } catch (error) {
      // Storage may not have room for a second copy during an upgrade.
      if (
        !previous &&
        JSON.parse(localStorage.getItem(id) ?? "null")?.settings?.photo ===
          photo
      ) {
        localStorage.setItem(id, JSON.stringify(next));
        return;
      }
      throw error;
    }
  } else localStorage.removeItem(backgroundKey);
  try {
    localStorage.setItem(id, compact);
  } catch (error) {
    if (previous === null) localStorage.removeItem(backgroundKey);
    else localStorage.setItem(backgroundKey, previous);
    throw error;
  }
}
// Original arrays had no month. Reject impossible dates instead of silently moving them.
export function migrate(user: string, month: string, today: string) {
  const rows: { id: number; name: string }[] = JSON.parse(
    localStorage.getItem("habitTracker_habits_" + user) || "[]",
  );
  const checks = JSON.parse(
    localStorage.getItem("habitTracker_data_" + user) || "{}",
  );
  if (!month || month > today.slice(0, 7) || !rows.length)
    throw Error("Choose a month with existing records.");
  return rows.map((row, i) => {
    const h = create(row.name, i % 8, month + "-01");
    checks[row.id]?.forEach((value: number, j: number) => {
      if (!value) return;
      const s = month + "-" + String(j + 1).padStart(2, "0");
      if (s > today || key(date(s)) !== s)
        throw Error(
          "Some checks fall outside this month or after today. Choose another month.",
        );
      h.checks.push(s);
    });
    return h;
  });
}
export async function photo(file: File) {
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}
