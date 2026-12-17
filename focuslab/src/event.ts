import type { Reminder } from "./organizer";
const stamp = (time: number) =>
  new Date(time)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
// Fold calendar lines by UTF-8 byte length without splitting code points.
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "",
    length = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (length + bytes > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += character;
    length += bytes;
  }
  return result;
}

export function calendarEvent(r: Reminder) {
  const title = r.title
    .replace(/[\\,;]/g, "\\$&")
    .replace(/\r\n|\r|\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Habitweft//Reminders//EN",
    "BEGIN:VEVENT",
    "UID:" + r.id + "@habitweft",
    "DTSTAMP:" + stamp(Date.now()),
    "DTSTART:" + stamp(r.due),
    "DURATION:PT10M",
    "SUMMARY:" + title,
    "BEGIN:VALARM",
    "TRIGGER:PT0S",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + title,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
