import { key, shift } from "./calendar.ts";

export const formats = [
  "Text",
  "Bullets",
  "Numbered",
  "Checklist",
  "Choice",
] as const;
export const tones = ["Paper", "Sage", "Sky", "Lavender", "Peach"] as const;
export type Line = { text: string; checked: boolean };
export type Note = {
  id: string;
  title: string;
  format: (typeof formats)[number];
  lines: Line[];
  tone: (typeof tones)[number];
  pinned: boolean;
  updated: number;
};
export type Reminder = {
  id: string;
  title: string;
  due: number;
  noteId?: string;
  completed?: number;
};

export const blank = (text = ""): Line => ({ text, checked: false });
export function noteTitle(n: Note) {
  return (
    n.title.trim() ||
    n.lines
      .find((l) => l.text.trim())
      ?.text.trim()
      .slice(0, 80) ||
    "Untitled"
  );
}
export function selectLine(n: Note, index: number): Note {
  const lines = n.lines.map((l, i) => ({
    ...l,
    checked:
      n.format === "Choice"
        ? i === index
        : i === index
          ? !l.checked
          : l.checked,
  }));
  return { ...n, lines };
}
export function cleanNote(n: Note): Note {
  const lines =
    n.format === "Text" ? n.lines : n.lines.filter((l) => l.text.trim());
  const first = lines.findIndex((l) => l.checked);
  return {
    ...n,
    title: n.title.trim(),
    lines: lines.map((l, i) => ({
      ...l,
      checked:
        n.format === "Choice"
          ? i === first
          : n.format === "Checklist" && l.checked,
    })),
    updated: Date.now(),
  };
}
export function detach(reminders: Reminder[], id: string) {
  return reminders.map((r) =>
    r.noteId === id ? { ...r, noteId: undefined } : r,
  );
}
export const isDue = (r: Reminder, now: number) => !r.completed && r.due <= now;
export function schedule(items: Reminder[], now: number) {
  const today = key(new Date(now)),
    tomorrow = shift(today, 1);
  const groups: {
    "Due now": Reminder[];
    Today: Reminder[];
    Tomorrow: Reminder[];
    Later: Reminder[];
    Completed: Reminder[];
  } = { "Due now": [], Today: [], Tomorrow: [], Later: [], Completed: [] };
  for (const r of [...items].sort((a, b) => a.due - b.due)) {
    const day = key(new Date(r.due));
    if (r.completed) groups.Completed.push(r);
    else if (isDue(r, now)) groups["Due now"].push(r);
    else if (day === today) groups.Today.push(r);
    else if (day === tomorrow) groups.Tomorrow.push(r);
    else groups.Later.push(r);
  }
  groups.Completed.sort((a, b) => b.completed! - a.completed!);
  return groups;
}
export function localTime(t: number) {
  const d = new Date(t);
  return (
    key(d) +
    "T" +
    String(d.getHours()).padStart(2, "0") +
    ":" +
    String(d.getMinutes()).padStart(2, "0")
  );
}
