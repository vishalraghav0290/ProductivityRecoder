import { useDateScroll, useTrackerView } from "./useTrackerView";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  SlidersHorizontal,
  X,
  CalendarDays,
  Settings2,
  PenLine,
  Download,
  Layers2,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import "./welcome.css";
import "./organizer.css";
import { Organizer } from "./Organizer";
import { useReminderClock } from "./Reminders";
import { isDue } from "./organizer";
import {
  buckets,
  date,
  key,
  move,
  period,
  planAt,
  weeklyGoal,
  scheduled,
  stats,
  type Habit,
} from "./calendar";
import { migrate, persist, type Data } from "./storage";
import { Appearance, Badge, Editor } from "./Editor";
import { Chart, weekday } from "./Chart";

import { Export } from "./Export";

import { remembered, Welcome, Avatar, type Session } from "./Profile";

const pages = ["Tracker", "Insights", "Notes", "Reminders"] as const;
const now = () => key(new Date());
const format = (s: string, options: Intl.DateTimeFormatOptions) =>
  date(s).toLocaleDateString("en-US", options);
function title(days: string[]) {
  const first = days[0],
    last = days.at(-1)!;
  if (days.length > 7) return format(first, { month: "long", year: "numeric" });
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatRange(date(first), date(last));
}

function App({
  session: { initial, profile },
  leave,
}: {
  session: Session;
  leave: () => void;
}) {
  const [today, setToday] = useState(now);
  const [selected, select] = useState<string | null>(null);
  const anchor = selected ?? today;
  const [view, switchView] = useTrackerView();
  const [data, setData] = useState(initial.data);
  useEffect(() => {
    if (!localStorage.getItem(initial.id)) {
      try {
        persist(initial.id, initial.data);
      } catch {
        warn("Browser storage is full. Changes may not persist.");
      }
    }
  }, [initial]);
  const { habits, settings, journal } = data;
  const [warning, warn] = useState("");
  const [modal, open] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [page, show] = useState<(typeof pages)[number]>("Tracker");
  const insights = page === "Insights";
  const tracker = page === "Tracker";
  const time = useReminderClock(data.reminders);
  const due = data.reminders
    .filter((r) => isDue(r, time))
    .sort((a, b) => a.due - b.due);
  const pending = data.reminders.some((r) => !r.completed);
  const [month, pick] = useState(today.slice(0, 7));
  useEffect(() => {
    const refresh = () => setToday(now());
    const timer = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  const days = period(anchor, view);
  const first = days[0],
    last = days.at(-1)!;
  const [table, recenter] = useDateScroll(
    anchor,
    view,
    !tracker,
    settings.size,
  );
  function save(change: Partial<Data>) {
    const next = { ...data, ...change };
    try {
      persist(initial.id, next);
      setData(next);
      warn("");
      return true;
    } catch {
      warn(
        "Could not save. Free browser storage or remove the background image.",
      );
      return false;
    }
  }
  function update(rows: Habit[]) {
    if (save({ habits: rows })) open("");
  }
  function toggle(h: Habit, s: string) {
    if (s > today || !scheduled(h, s)) return;
    const checks = h.checks.includes(s)
      ? h.checks.filter((x) => x !== s)
      : [...h.checks, s];
    update(habits.map((x) => (x === h ? { ...x, checks } : x)));
  }
  const editing = habits.find((h) => h.id === modal);
  const index = editing ? habits.indexOf(editing) : -1;
  const visible = habits.filter(
    (h) => h.start <= last && (!h.end || h.end > first),
  );
  const summary = stats(habits, days, today, view);
  const go = (n: number) => {
    const next = move(anchor, view, n);
    if (period(next, view)[0] <= today && next >= "1900-01-01")
      select(next > today ? today : next);
  };
  const entry = journal[anchor] ?? { mood: 0, motivation: 0 };
  return (
    <div
      className={[
        "app",
        settings.size,
        settings.theme,
        settings.glass ? "frost" : "",
        settings.photo ? "wallpaper" : "",
      ].join(" ")}
      style={
        {
          "--accent": settings.accent,
          "--round": settings.radius + "px",
          backgroundImage: settings.photo
            ? "url(" + settings.photo + ")"
            : undefined,
        } as CSSProperties
      }
    >
      <main>
        <nav>
          <div className="brand">
            <Layers2 /> Habitweft
          </div>
          <div className="tabs">
            {pages.map((label) => (
              <button
                key={label}
                aria-pressed={page === label}
                aria-description={
                  label === "Reminders" && pending
                    ? due.length
                      ? due.length + " due"
                      : "Upcoming reminders"
                    : undefined
                }
                onClick={() => show(label)}
              >
                {label}
                {label === "Reminders" && pending && (
                  <i
                    aria-hidden="true"
                    className={due.length ? "redDot" : "pendingDot"}
                  />
                )}
              </button>
            ))}
          </div>
          <button
            className="exportButton"
            aria-label="Export"
            title="Export progress"
            onClick={() => open("export")}
          >
            <Download />
            <span>Export</span>
          </button>
          <button
            aria-label="Appearance"
            title="Appearance"
            onClick={() => open("style")}
          >
            <SlidersHorizontal />
          </button>
          <button
            aria-label="Return to profiles"
            title={profile.name + " · Switch profile"}
            onClick={leave}
          >
            <Avatar seed={profile.seed} />
          </button>
        </nav>
        <div role="status" className="reminderStatus">
          {due.length > 0 && page !== "Reminders" && (
            <button className="dueBar panel" onClick={() => show("Reminders")}>
              <Bell />
              <strong>{due.length} due</strong>
              <span>{due[0].title}</span>
              <ChevronRight />
            </button>
          )}
        </div>
        {page === "Notes" || page === "Reminders" ? (
          <Organizer
            data={data}
            page={page}
            go={show}
            now={time}
            save={save}
            warning={warning}
          />
        ) : (
          <>
            {initial.legacy && !data.imported && (
              <section className="panel import">
                FocusLab saved day numbers only. Choose the original month to
                import your habits and checks.
                <input
                  aria-label="Original month"
                  type="month"
                  max={today.slice(0, 7)}
                  value={month}
                  onChange={(e) => pick(e.target.value)}
                />
                <button
                  onClick={() => {
                    try {
                      save({
                        habits: [
                          ...habits,
                          ...migrate(initial.user, month, today),
                        ],
                        imported: month,
                      });
                    } catch (e) {
                      alert((e as Error).message);
                    }
                  }}
                >
                  Import once
                </button>
              </section>
            )}
            {warning && !modal && <p role="alert">{warning}</p>}
            <div
              className="toolbar panel"
              onTouchStart={(e) => {
                const t = e.touches[0];
                touch.current =
                  e.touches.length === 1
                    ? { x: t.clientX, y: t.clientY }
                    : null;
              }}
              onTouchCancel={() => (touch.current = null)}
              onTouchEnd={(e) => {
                const start = touch.current;
                touch.current = null;
                if (!start || e.touches.length) return;
                const dx = e.changedTouches[0].clientX - start.x,
                  dy = e.changedTouches[0].clientY - start.y;
                if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy))
                  go(dx < 0 ? 1 : -1);
              }}
            >
              <div className="row">
                <h1 aria-live="polite">
                  <label className="date">
                    <CalendarDays />
                    {title(days)}
                    <input
                      aria-label="Jump to date"
                      type="date"
                      min="1900-01-01"
                      max={today}
                      value={anchor}
                      onChange={(e) => {
                        if (e.target.value && e.target.validity.valid)
                          select(e.target.value);
                      }}
                    />
                  </label>
                </h1>
                <button aria-label="Previous period" onClick={() => go(-1)}>
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Next period"
                  disabled={last >= today}
                  onClick={() => go(1)}
                >
                  <ChevronRight />
                </button>
                <button
                  onClick={() => {
                    select(null);
                    recenter();
                  }}
                >
                  Today
                </button>
              </div>
              <div className="metrics">
                <div>
                  <span>Habits</span>
                  <b>{visible.length}</b>
                </div>
                <div>
                  <span>Completed</span>
                  <b>
                    {summary.done} <small>/ {summary.total}</small>
                  </b>
                </div>
                <div>
                  <span>Progress</span>
                  <b>
                    {summary.rate === null ? "—" : summary.rate + "%"}
                    <progress
                      aria-label="Completion"
                      value={summary.done}
                      max={summary.total || 1}
                    />
                  </b>
                </div>
              </div>
            </div>
            <div className={"layout " + (insights ? "insights" : "")}>
              <section className="panel grid">
                <div className="gridTop">
                  <h2>{insights ? "Insights" : "My habits"}</h2>
                  {!insights && (
                    <button
                      className="icon"
                      onClick={() => open("manage")}
                      title="Manage habits"
                      aria-label="Manage habits"
                    >
                      <Settings2 />
                    </button>
                  )}
                  <div className="segments">
                    {(["Day", "Week", "Month"] as const).map((v) => (
                      <button
                        key={v}
                        aria-pressed={view === v}
                        onClick={() => switchView(v)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>

                  {!insights && (
                    <button
                      className="new"
                      aria-label="New habit"
                      onClick={() => open("add")}
                    >
                      <Plus />
                      <span>New habit</span>
                    </button>
                  )}
                </div>
                {!insights && (
                  <div className="scroll" ref={table}>
                    <table className={view}>
                      <thead>
                        {view === "Month" && (
                          <tr className="weeks">
                            <th rowSpan={2}>Habit</th>
                            {buckets(days, view).map((g, i) => (
                              <th
                                key={g[0]}
                                colSpan={g.length}
                                scope="colgroup"
                                title={"Week " + (i + 1)}
                              >
                                {g.length < 4 ? "W" : "Week "}
                                {i + 1}
                              </th>
                            ))}
                            <th rowSpan={2}>Done</th>
                          </tr>
                        )}
                        <tr className="dates">
                          {view !== "Month" && <th>Habit</th>}
                          {days.map((s) => (
                            <th
                              key={s}
                              data-day={s}
                              className={s === today ? "current" : ""}
                            >
                              <button
                                aria-label={"Open " + s}
                                disabled={s > today}
                                onClick={() => {
                                  select(s === today ? null : s);
                                  switchView("Day");
                                }}
                              >
                                {view === "Month" ? weekday(s)[0] : weekday(s)}
                                <b>{date(s).getDate()}</b>
                              </button>
                            </th>
                          ))}
                          {view !== "Month" && <th>Done</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {visible.map((h) => {
                          const count = stats([h], days, today, view);
                          const goal = planAt(h, anchor)?.weekly
                            ? weeklyGoal(h, anchor, today)
                            : undefined;
                          const met = goal && goal.done === goal.target;
                          return (
                            <tr key={h.id}>
                              <th scope="row">
                                <button
                                  disabled={!!h.end}
                                  onClick={() => open(h.id)}
                                >
                                  <Badge icon={h.icon} />
                                  <span>
                                    {h.name}
                                    {goal && (
                                      <small
                                        className={met ? "quota met" : "quota"}
                                      >
                                        {view === "Month"
                                          ? goal.target +
                                            (goal.target === 1
                                              ? " day"
                                              : " days") +
                                            " / week"
                                          : met
                                            ? "Goal met · " +
                                              goal.done +
                                              "/" +
                                              goal.target
                                            : view === "Day"
                                              ? goal.done +
                                                "/" +
                                                goal.target +
                                                " this week"
                                              : "Any " +
                                                goal.target +
                                                (goal.target === 1
                                                  ? " day"
                                                  : " days")}
                                      </small>
                                    )}
                                  </span>
                                </button>
                              </th>
                              {days.map((s) => {
                                const checked = h.checks.includes(s);
                                return (
                                  <td
                                    key={s}
                                    className={today === s ? "current" : ""}
                                  >
                                    {scheduled(h, s) ? (
                                      <button
                                        aria-pressed={checked}
                                        aria-label={h.name + " " + s}
                                        className={
                                          planAt(h, s)?.weekly
                                            ? "check flexible"
                                            : "check"
                                        }
                                        disabled={s > today}
                                        onClick={() => toggle(h, s)}
                                      >
                                        {checked && <Check strokeWidth={3} />}
                                      </button>
                                    ) : (
                                      <span title="Not scheduled">–</span>
                                    )}
                                  </td>
                                );
                              })}
                              <td className="count">
                                {count.total ? (
                                  <>
                                    {count.done}
                                    <span>/{count.total}</span>
                                  </>
                                ) : (
                                  "–"
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {!visible.length && (
                      <p className="noHabits">No habits for this period.</p>
                    )}
                  </div>
                )}
                {insights && (
                  <section className="analysis">
                    <h2>By habit</h2>
                    {visible.map((h) => {
                      const p = stats([h], days, today, view);
                      const goal =
                        view === "Day" && planAt(h, anchor)?.weekly
                          ? weeklyGoal(h, anchor, today)
                          : undefined;
                      const done = goal?.done ?? p.done;
                      const total = goal?.target ?? p.total;
                      return (
                        <div key={h.id}>
                          <Badge icon={h.icon} />
                          <span>
                            {h.name}
                            {goal && <small className="quota">This week</small>}
                          </span>
                          <progress
                            aria-label={h.name}
                            value={done}
                            max={total || 1}
                          />
                          {total ? done + "/" + total : "–"}
                        </div>
                      );
                    })}
                    <h2>Daily ratings</h2>
                    {days
                      .filter((s) => journal[s])
                      .map((s) => (
                        <div key={s}>
                          {weekday(s)} {date(s).getDate()}
                          <span>
                            Mood {journal[s].mood || "—"}
                          </span>Motivation {journal[s].motivation || "—"}
                        </div>
                      ))}
                    {!days.some((s) => journal[s]) && (
                      <p>No ratings in this period.</p>
                    )}
                  </section>
                )}
              </section>
              <aside>
                <Chart habits={habits} days={days} today={today} view={view} />
                <section className="panel journal">
                  <h2>
                    <PenLine /> Daily check-in
                  </h2>
                  <p>
                    {format(anchor, {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  {(["mood", "motivation"] as const).map((k) => (
                    <div key={k} className="rating">
                      {k}
                      <div className="row">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            aria-label={k + " " + n}
                            key={n}
                            aria-pressed={entry[k] === n}
                            onClick={() =>
                              save({
                                journal: {
                                  ...journal,
                                  [anchor]: {
                                    ...entry,
                                    [k]: entry[k] === n ? 0 : n,
                                  },
                                },
                              })
                            }
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              </aside>
            </div>
          </>
        )}
        <footer>{profile.name} · Saved in this browser</footer>
      </main>
      <dialog ref={dialog} onCancel={() => open("")}>
        <button aria-label="Close" className="close" onClick={() => open("")}>
          <X />
        </button>
        {warning && <p role="alert">{warning}</p>}
        {modal === "export" && (
          <Export
            data={data}
            view={view}
            anchor={anchor}
            today={today}
            name={profile.name}
          />
        )}
        {modal === "style" && (
          <Appearance
            value={settings}
            change={(settings) => save({ settings })}
          />
        )}
        {modal === "manage" && (
          <div className="options">
            <h2>Manage habits</h2>
            {habits.map((h) => (
              <button
                key={h.id}
                onClick={() =>
                  h.end
                    ? update(
                        habits.map((x) =>
                          x === h ? { ...x, end: undefined } : x,
                        ),
                      )
                    : open(h.id)
                }
              >
                {h.name}
                {h.end ? " · Undo archive" : ""}
              </button>
            ))}
          </div>
        )}
        {(modal === "add" || editing) && (
          <Editor
            key={modal}
            today={today}
            habit={editing}
            index={index}
            last={index === habits.length - 1}
            save={(h) =>
              update(
                editing
                  ? habits.map((x) => (x === editing ? h : x))
                  : [...habits, h],
              )
            }
            remove={(archive) => {
              if (
                confirm(
                  archive
                    ? "Keep history through today and stop tracking tomorrow?"
                    : "Permanently delete this habit and its history?",
                )
              )
                update(
                  archive
                    ? habits.map((x) =>
                        x === editing
                          ? { ...x, end: move(today, "Day", 1) }
                          : x,
                      )
                    : habits.filter((x) => x !== editing),
                );
            }}
            move={(n) => {
              const rows = [...habits];
              rows.splice(index + n, 0, ...rows.splice(index, 1));
              save({ habits: rows });
            }}
          />
        )}
      </dialog>
    </div>
  );
}
function Root({ current }: { current: ReturnType<typeof remembered> }) {
  const [session, enter] = useState<Session>();
  const [last, remember] = useState(current);
  return session ? (
    <App
      session={session}
      leave={() => {
        remember(session.profile);
        enter(undefined);
      }}
    />
  ) : (
    <Welcome current={last} enter={enter} />
  );
}
try {
  createRoot(document.getElementById("root")!).render(
    <Root current={remembered()} />,
  );
} catch {
  document.getElementById("root")!.textContent =
    "Unable to load profiles. Check browser storage permissions.";
}
