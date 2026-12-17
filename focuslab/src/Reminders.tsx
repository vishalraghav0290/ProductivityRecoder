import { useEffect, useState } from "react";
import {
  Bell,
  CalendarPlus,
  Check,
  Circle,
  Clock3,
  NotebookText,
  Plus,
  Trash2,
} from "lucide-react";
import {
  isDue,
  localTime,
  noteTitle,
  schedule,
  type Note,
  type Reminder,
} from "./organizer";
import { calendarEvent } from "./event";

const dayTime = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  year: "numeric",
});
const clock = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});
export const newReminder = (note?: Note): Reminder => ({
  id: crypto.randomUUID(),
  due: Math.ceil((Date.now() + 3600000) / 60000) * 60000,
  title: note ? noteTitle(note) : "",
  noteId: note?.id,
});

export function useReminderClock(items: Reminder[]) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    let timer: number;
    function refresh() {
      const t = Date.now();
      set(t);
      clearTimeout(timer);
      const delay = items.reduce(
        (ms, r) => (!r.completed && r.due > t ? Math.min(ms, r.due - t) : ms),
        60000,
      );
      timer = window.setTimeout(refresh, delay);
    }
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [items]);
  return now;
}
function download(r: Reminder) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([calendarEvent(r)], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "Habitweft-reminder.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export function Reminders({
  items,
  notes,
  edit,
  note,
  update,
  now,
}: {
  items: Reminder[];
  notes: Note[];
  edit: (r: Reminder) => void;
  note: (n: Note) => void;
  update: (r: Reminder) => void;
  now: number;
}) {
  const groups = schedule(items, now);
  return (
    <section className="organizer">
      <div className="orgHead panel">
        <h1>Reminders</h1>
        <button className="primary" onClick={() => edit(newReminder())}>
          <Plus />
          New reminder
        </button>
      </div>
      {!items.length && (
        <div className="blank panel">
          <Bell />
          <h2>No reminders yet</h2>
          <p>Set a time here, or tap the bell on a note.</p>
        </div>
      )}
      <div className="agenda">
        {Object.entries(groups).map(
          ([group, rows]) =>
            rows.length > 0 && (
              <section
                className={"panel group " + (group === "Due now" ? "late" : "")}
                key={group}
              >
                <h2>
                  {group}
                  <span>{rows.length}</span>
                </h2>
                {rows.map((r) => {
                  const linked = notes.find((n) => n.id === r.noteId);
                  const short = group === "Today" || group === "Tomorrow";
                  return (
                    <div
                      key={r.id}
                      className={"reminder " + (r.completed ? "finished" : "")}
                    >
                      <button
                        className="complete"
                        onClick={() =>
                          update({
                            ...r,
                            completed: r.completed ? undefined : Date.now(),
                          })
                        }
                        aria-label={
                          (r.completed ? "Reopen " : "Complete ") + r.title
                        }
                      >
                        {r.completed ? <Check /> : <Circle />}
                      </button>
                      <div className="details">
                        <button className="subject" onClick={() => edit(r)}>
                          {r.title}
                        </button>
                        <div>
                          <time dateTime={new Date(r.due).toISOString()}>
                            <Clock3 />
                            {(short ? clock : dayTime).format(r.due)}
                          </time>
                          {linked && (
                            <button
                              className="linked"
                              onClick={() => note(linked)}
                            >
                              <NotebookText />
                              {noteTitle(linked)}
                            </button>
                          )}
                        </div>
                      </div>
                      {isDue(r, now) && (
                        <button
                          className="snooze"
                          onClick={() =>
                            update({ ...r, due: Date.now() + 600000 })
                          }
                        >
                          Snooze 10 min
                        </button>
                      )}
                      {!r.completed && r.due > now && (
                        <button
                          className="calendar"
                          aria-label={"Download calendar event for " + r.title}
                          title="Download calendar event"
                          onClick={() => download(r)}
                        >
                          <CalendarPlus />
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
            ),
        )}
      </div>
      <p className="explanation">
        Alerts appear here while your profile is open. For alerts outside
        Habitweft, import a reminder’s calendar file into your calendar app.
        Later changes won’t sync.
      </p>
    </section>
  );
}

export function ReminderForm({
  original,
  existing,
  notes,
  save,
  remove,
  dirty,
}: {
  original: Reminder;
  existing: boolean;
  notes: Note[];
  save: (r: Reminder) => void;
  remove: () => void;
  dirty: () => void;
}) {
  const [title, rename] = useState(original.title);
  const [time, pick] = useState(localTime(original.due));
  const [link, attach] = useState(original.noteId ?? "");
  const [error, fail] = useState("");
  function quick(minutes: number) {
    const later = new Date(
      Math.ceil(Date.now() / 60000) * 60000 + minutes * 60000,
    );
    if (!minutes) {
      later.setTime(Date.now());
      later.setDate(later.getDate() + 1);
      later.setHours(9, 0);
    }
    pick(localTime(later.getTime()));
    dirty();
    fail("");
  }
  return (
    <form
      className="reminderForm"
      onChange={() => {
        dirty();
        fail("");
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const changed = time !== localTime(original.due);
        const due = changed ? new Date(time).getTime() : original.due;
        if (!Number.isFinite(due) || localTime(due) !== time) {
          fail("Choose a valid local date and time.");
          return;
        }
        if ((changed || !existing) && due <= Date.now()) {
          fail("Choose a future time for the reminder.");
          return;
        }
        if (title.trim())
          save({
            ...original,
            title: title.trim(),
            noteId: link || undefined,
            due,
            completed: changed ? undefined : original.completed,
          });
      }}
    >
      <h2>{existing ? "Edit reminder" : "New reminder"}</h2>
      <label>
        Remind me to
        <input
          autoFocus
          required
          maxLength={180}
          placeholder="Call the dentist"
          value={title}
          onChange={(e) => rename(e.target.value)}
        />
      </label>
      <label>
        Local date and time
        <input
          type="datetime-local"
          required
          value={time}
          onChange={(e) => pick(e.target.value)}
        />
      </label>
      <div className="quick">
        <button type="button" onClick={() => quick(10)}>
          In 10 min
        </button>
        <button type="button" onClick={() => quick(60)}>
          In 1 hour
        </button>
        <button type="button" onClick={() => quick(0)}>
          Tomorrow 9 am
        </button>
      </div>
      {notes.length > 0 && (
        <label>
          Linked note
          <select value={link} onChange={(e) => attach(e.target.value)}>
            <option value="">None</option>
            {notes.map((n) => (
              <option key={n.id} value={n.id}>
                {noteTitle(n)}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {existing && (
          <button type="button" className="danger" onClick={remove}>
            <Trash2 />
            Delete
          </button>
        )}
        <button className="primary" disabled={!title.trim() || !time}>
          Save reminder
        </button>
      </div>
    </form>
  );
}
