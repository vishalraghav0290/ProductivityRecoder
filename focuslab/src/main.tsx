import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  SlidersHorizontal,
  X,
  CalendarDays,
  Settings2,
  PenLine,
  ChartNoAxesColumn,
  LayoutGrid,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import "./welcome.css";
import {
  date,
  key,
  move,
  period,
  scheduled,
  stats,
  type View,
  type Habit,
} from "./calendar";
import { migrate, type Data } from "./storage";
import { Appearance, Badge, Editor } from "./Editor";
import { Chart, weekday } from "./Chart";
import { Landscape } from "./Landscape";
import { Export } from "./Export";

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
import { remembered, Welcome, Avatar, type Session } from "./Profile";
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
  const [view, switchView] = useState<View>(() =>
    innerWidth < 660 ? "Day" : "Week",
  );

  const [data, setData] = useState(initial.data);
  useEffect(() => {
    if (!localStorage.getItem(initial.id)) {
      try {
        localStorage.setItem(initial.id, JSON.stringify(initial.data));
      } catch {
        warn("Browser storage is full. Changes may not persist.");
      }
    }
  }, [initial]);
  const { habits, settings, journal } = data;
  const [warning, warn] = useState("");
  const [modal, open] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const touch = useRef([0, 0]);
  const [insights, show] = useState(false);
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
  useEffect(() => {
    const box = table.current;
    if (!box) return;
    const cell = box.querySelector<HTMLElement>(".current");
    box.scrollLeft = cell ? cell.offsetLeft - box.clientWidth * 0.6 : 0;
  }, [first, view, today, insights]);
  function save(change: Partial<Data>) {
    const next = { ...data, ...change };
    try {
      localStorage.setItem(initial.id, JSON.stringify(next));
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
  const summary = stats(habits, [today], today);
  const go = (n: number) => {
    const next = move(anchor, view, n);
    if (period(next, view)[0] <= today && next >= "1900-01-01")
      select(next > today ? today : next);
  };
  const entry = journal[anchor] ?? { mood: 0, motivation: 0 };
  return (
    <div
      className={"app " + settings.size + " " + settings.theme}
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
      <header>
        <nav>
          <button onClick={() => open("export")}>Export</button>
          <button aria-label="Return to profiles" onClick={leave}>
            <Avatar seed={profile.seed} />
          </button>
          <div className="brand">
            <span>
              <Check strokeWidth={3} />
            </span>
            Habitweft
          </div>
          <div className="tabs">
            {["Tracker", "Insights"].map((label, i) => (
              <button
                key={label}
                aria-pressed={!!i === insights}
                onClick={() => show(!!i)}
              >
                {i ? <ChartNoAxesColumn /> : <LayoutGrid />}
                {label}
              </button>
            ))}
          </div>
          <button
            aria-label="Appearance"
            title="Appearance"
            onClick={() => open("style")}
          >
            <SlidersHorizontal />
          </button>
          <button className="primary" onClick={() => open("add")}>
            <Plus /> New habit
          </button>
        </nav>
      </header>
      <main>
        <section className="hero">
          {settings.landscape && <Landscape />}
          <div>
            <div className="kicker">
              {format(today, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </div>
            <h1>{insights ? "Your insights" : "Habit tracker"}</h1>
            <div className="row">
              <progress
                max={summary.total || 1}
                value={summary.done}
                aria-label="Today"
              />
              {summary.done} of {summary.total} done today
            </div>
          </div>
        </section>
        {initial.legacy && !data.imported && (
          <section className="panel import">
            FocusLab saved day numbers only. Choose the original month to import
            your habits and checks.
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
                    habits: [...habits, ...migrate(initial.user, month, today)],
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
          className="toolbar"
          onTouchStart={(e) =>
            (touch.current = [e.touches[0].clientX, e.touches[0].clientY])
          }
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touch.current[0],
              dy = e.changedTouches[0].clientY - touch.current[1];
            if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy))
              go(dx < 0 ? 1 : -1);
          }}
        >
          <div className="row">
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
            <button onClick={() => select(null)}>Today</button>
          </div>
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
        </div>
        <div className={"layout " + (insights ? "insights" : "")}>
          {!insights && (
            <section className="panel grid">
              <div className="scroll" ref={table}>
                <table className={view}>
                  <thead>
                    <tr>
                      <th>
                        <button onClick={() => open("manage")}>
                          Habits <Settings2 />
                        </button>
                      </th>
                      {days.map((s) => (
                        <th key={s} className={s === today ? "current" : ""}>
                          <button
                            disabled={s > today}
                            onClick={() => {
                              select(s === today ? null : s);
                              switchView("Day");
                            }}
                          >
                            {weekday(s)}
                            <b>{date(s).getDate()}</b>
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((h) => (
                      <tr key={h.id}>
                        <th scope="row">
                          <button disabled={!!h.end} onClick={() => open(h.id)}>
                            <Badge icon={h.icon} />
                            <span>{h.name}</span>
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
                                  className="check"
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button className="add" onClick={() => open("add")}>
                <Plus />
                Add habit
              </button>
            </section>
          )}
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
          {insights && (
            <section className="panel analysis">
              <h2>By habit</h2>
              {visible.map((h) => {
                const p = stats([h], days, today);
                return (
                  <div key={h.id}>
                    <Badge icon={h.icon} />
                    <span>{h.name}</span>
                    <progress
                      aria-label={h.name}
                      value={p.done}
                      max={p.total || 1}
                    />
                    {p.done}/{p.total}
                  </div>
                );
              })}
              <h2>Daily ratings</h2>
              {days
                .filter((s) => journal[s])
                .map((s) => (
                  <div key={s}>
                    {weekday(s)} {date(s).getDate()}
                    <span>Mood {journal[s].mood || "—"}</span>Motivation{" "}
                    {journal[s].motivation || "—"}
                  </div>
                ))}
              {!days.some((s) => journal[s]) && (
                <p>No ratings in this period.</p>
              )}
            </section>
          )}
        </div>
        <footer>
          Habitweft · Private habit tracker · Saved in this browser
        </footer>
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
