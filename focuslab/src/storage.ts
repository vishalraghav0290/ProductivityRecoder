import { daily, key, date, type Habit } from "./calendar";
export type Settings = {
  accent: string;
  theme: string;
  size: string;
  radius: number;
  photo: string;
  landscape: boolean;
};
export type Data = {
  habits: Habit[];
  journal: Record<string, { mood: number; motivation: number }>;
  settings: Settings;
  imported?: string;
};
export const defaults: Settings = {
  accent: "#16765b",
  theme: "Light",
  size: "Regular",
  radius: 20,
  photo: "",
  landscape: true,
};
export function create(
  name: string,
  icon: number,
  start: string,
  days = daily,
): Habit {
  return {
    id: crypto.randomUUID(),
    name,
    icon,
    start,
    plans: [{ from: start, days }],
    checks: [],
  };
}
export function load(today: string) {
  const user =
    JSON.parse(localStorage.getItem("focuslab_current_user") || "null")?.id ??
    "anon";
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
        journal: {},
        settings: defaults,
      };
  return { id, data, legacy: !!old, user };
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
