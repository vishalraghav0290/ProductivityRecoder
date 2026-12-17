import { useState } from "react";
import {
  Droplets,
  Footprints,
  BookOpen,
  Brain,
  Flower2,
  NotebookPen,
  Dumbbell,
  Moon,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { daily, type Habit } from "./calendar";
import { create, defaults, photo, type Settings } from "./storage";
export const icons = [
  Droplets,
  Footprints,
  BookOpen,
  Brain,
  Flower2,
  NotebookPen,
  Dumbbell,
  Moon,
];
export function Badge({ icon }: { icon: number }) {
  const Symbol = icons[icon];
  return (
    <span className={"badge icon" + icon}>
      <Symbol size={19} />
    </span>
  );
}
export function Editor({
  habit,
  today,
  save,
  remove,
  move,
  index,
  last,
}: {
  habit?: Habit;
  today: string;
  save: (h: Habit) => void;
  remove: (archive: boolean) => void;
  move: (n: number) => void;
  index: number;
  last: boolean;
}) {
  const [name, setName] = useState(habit?.name ?? "");
  const [icon, setIcon] = useState(habit?.icon ?? 0);
  const [days, setDays] = useState(habit?.plans.at(-1)?.days ?? daily);
  const [start, setStart] = useState(habit?.start ?? today);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !days.length) return;
        if (!habit) return save(create(name.trim(), icon, start, days));
        const plans = [
          ...habit.plans.filter((p) => p.from < today),
          { from: today, days },
        ];
        save({ ...habit, name: name.trim(), icon, plans });
      }}
    >
      <h2>{habit ? "Edit habit" : "New habit"}</h2>
      <label>
        Habit name
        <input
          autoFocus
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Read 20 pages"
        />
      </label>
      <div className="choices">
        {icons.map((_, i) => (
          <button
            type="button"
            key={i}
            aria-label={
              [
                "Water",
                "Walk",
                "Read",
                "Focus",
                "Meditate",
                "Journal",
                "Workout",
                "Sleep",
              ][i]
            }
            aria-pressed={i === icon}
            onClick={() => setIcon(i)}
          >
            <Badge icon={i} />
          </button>
        ))}
      </div>
      {!habit && (
        <label>
          Start date
          <input
            type="date"
            required
            min="1900-01-01"
            max={today}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
      )}
      <div>Repeat {habit ? "from today" : ""}</div>
      <div className="choices">
        {daily.map((d, i) => (
          <button
            key={d}
            type="button"
            aria-pressed={days.includes(d)}
            onClick={() =>
              setDays(
                days.includes(d) ? days.filter((x) => x !== d) : [...days, d],
              )
            }
          >
            {"MTWTFSS"[i]}
          </button>
        ))}
      </div>
      {habit && (
        <div className="row">
          <button type="button" disabled={!index} onClick={() => move(-1)}>
            <ArrowUp />
            Up
          </button>
          <button type="button" disabled={last} onClick={() => move(1)}>
            <ArrowDown />
            Down
          </button>
          <button type="button" onClick={() => remove(true)}>
            Archive
          </button>
          <button
            className="danger"
            type="button"
            onClick={() => remove(false)}
          >
            Delete
          </button>
        </div>
      )}
      <button className="primary" disabled={!name.trim() || !days.length}>
        {habit ? "Save changes" : "Add habit"}
      </button>
    </form>
  );
}
export function Appearance({
  value,
  change,
}: {
  value: Settings;
  change: (s: Settings) => void;
}) {
  const update = (s: Partial<Settings>) => change({ ...value, ...s });
  const [busy, setBusy] = useState(false);
  return (
    <div className="options">
      <h2>Appearance</h2>
      {(["theme", "size"] as const).map((field) => (
        <div key={field} className="segments">
          {(field === "theme"
            ? ["Light", "Dark", "System"]
            : ["Compact", "Regular", "Large"]
          ).map((v) => (
            <button
              key={v}
              aria-pressed={v === value[field]}
              onClick={() => update({ [field]: v })}
            >
              {v}
            </button>
          ))}
        </div>
      ))}
      <div className="choices">
        {[defaults.accent, "#3159ae", "#7650b5", "#ae4b31", "#324057"].map(
          (accent) => (
            <button
              key={accent}
              aria-label={"Accent " + accent}
              aria-pressed={accent === value.accent}
              onClick={() => update({ accent })}
            >
              <i style={{ background: accent }} />
            </button>
          ),
        )}
      </div>
      <label>
        Corner radius · {value.radius}px
        <input
          type="range"
          min="0"
          max="32"
          value={value.radius}
          onChange={(e) => update({ radius: +e.target.value })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={value.landscape}
          onChange={() => update({ landscape: !value.landscape })}
        />{" "}
        Show landscape
      </label>
      <label>
        Page background · saved on this device
        <input
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            try {
              update({ photo: await photo(file) });
            } catch {
              alert("Unable to read this image. Try a JPEG or PNG.");
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {value.photo && (
        <button onClick={() => update({ photo: "" })}>Remove image</button>
      )}
      <button onClick={() => change(defaults)}>Reset appearance</button>
    </div>
  );
}
