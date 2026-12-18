import { useRef, useState } from "react";
import {
  BellPlus,
  Check,
  FileText,
  List,
  ListOrdered,
  ListChecks,
  CircleDot,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
  Pencil,
  NotebookPen,
} from "lucide-react";
import {
  blank,
  cleanNote,
  formats,
  noteTitle,
  selectLine,
  tones,
  type Note,
} from "./organizer";
import type { Reminder } from "./organizer";

const symbols = {
  Text: FileText,
  Bullets: List,
  Numbered: ListOrdered,
  Checklist: ListChecks,
  Choice: CircleDot,
};
const stamp = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
export function newNote(): Note {
  return {
    id: crypto.randomUUID(),
    title: "",
    format: "Text",
    lines: [blank()],
    tone: "Paper",
    pinned: false,
    updated: Date.now(),
  };
}
function Marker({
  note,
  index,
  onChange,
}: {
  note: Note;
  index: number;
  onChange: (n: Note) => void;
}) {
  if (note.format === "Numbered") return <span>{index + 1}.</span>;
  if (note.format === "Bullets") return <span>•</span>;
  const line = note.lines[index];
  return (
    <input
      aria-label={line.text || "Item " + (index + 1)}
      type={note.format === "Choice" ? "radio" : "checkbox"}
      name={"items-" + note.id}
      checked={line.checked}
      onChange={() => onChange(selectLine(note, index))}
    />
  );
}

type NotesProps = {
  notes: Note[];
  reminders: Reminder[];
  edit: (note: Note) => void;
  remind: (n: Note) => void;
  update: (n: Note) => void;
};
export function Notes({ notes, reminders, edit, remind, update }: NotesProps) {
  const [query, search] = useState("");
  const q = query.trim().toLowerCase();
  const found = notes
    .filter((n) =>
      [n.title, ...n.lines.map((l) => l.text)].some((s) =>
        s.toLowerCase().includes(q),
      ),
    )
    .sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated,
    );
  return (
    <section className="organizer">
      <div className="orgHead panel">
        <h1>Notes</h1>
        <label className="find">
          <Search />
          <input
            type="search"
            aria-label="Search notes"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search notes"
          />
        </label>
        <button
          className="primary"
          onClick={() => {
            search("");
            edit(newNote());
          }}
        >
          <Plus />
          New note
        </button>
      </div>
      {!found.length ? (
        <div className="blank panel">
          <NotebookPen />
          <h2>{q ? "No matching notes" : "Your notebook is empty"}</h2>
          {q ? (
            <button onClick={() => search("")}>Clear search</button>
          ) : (
            <p>
              Write a thought, make a checklist or collect options to choose
              from.
            </p>
          )}
        </div>
      ) : (
        <div className="sheets">
          {found.map((n) => {
            const Icon = symbols[n.format],
              title = noteTitle(n);
            const toggle = () => update({ ...n, pinned: !n.pinned });
            const pending = reminders.filter(
              (r) => r.noteId === n.id && !r.completed,
            ).length;
            const change = (value: Note) =>
              update({ ...value, updated: Date.now() });
            const contents = n.lines.map((l) => l.text).join("\n");
            return (
              <article key={n.id} className={"sheet panel " + n.tone}>
                <div className="sheetTop">
                  <Icon />
                  {n.format}
                  <button
                    aria-label={(n.pinned ? "Unpin " : "Pin ") + title}
                    aria-pressed={n.pinned}
                    title={n.pinned ? "Unpin note" : "Pin note"}
                    onClick={toggle}
                  >
                    <Pin fill={n.pinned ? "currentColor" : "none"} />
                  </button>
                </div>
                <h2>
                  <button onClick={() => edit(n)}>
                    {n.title || "Untitled note"}
                  </button>
                </h2>
                {n.format === "Text" ? (
                  <button className="plain" onClick={() => edit(n)}>
                    {contents}
                  </button>
                ) : (
                  <div className="items">
                    {n.lines.slice(0, 7).map((l, i) => (
                      <label
                        key={i}
                        className={
                          l.checked && n.format === "Checklist" ? "struck" : ""
                        }
                      >
                        <Marker note={n} index={i} onChange={change} />
                        <span>{l.text}</span>
                      </label>
                    ))}
                    {n.lines.length > 7 && (
                      <button onClick={() => edit(n)}>
                        View all {n.lines.length} items
                      </button>
                    )}
                  </div>
                )}
                <div className="sheetFoot">
                  <span>{stamp.format(n.updated)}</span>
                  <button
                    onClick={() => remind(n)}
                    aria-label={"Remind me about " + title}
                    title="Set a reminder"
                  >
                    <BellPlus />
                    {pending || null}
                  </button>
                  <button onClick={() => edit(n)} aria-label={"Edit " + title}>
                    <Pencil />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function NoteForm({
  original,
  existing,
  save,
  remove,
  dirty,
}: {
  original: Note;
  existing: boolean;
  save: (n: Note) => void;
  remove: () => void;
  dirty: () => void;
}) {
  const [note, set] = useState(original);
  const rows = useRef<HTMLDivElement>(null);
  const { lines, format } = note;
  function update(change: Partial<Note>) {
    dirty();
    set({ ...note, ...change });
  }
  function focus(index: number) {
    requestAnimationFrame(() =>
      rows.current
        ?.querySelectorAll<HTMLInputElement>('input[type="text"]')
        [index]?.focus(),
    );
  }
  function insert(index: number, texts = [""]) {
    const next = lines.slice();
    next.splice(index, 0, ...texts.map(blank));
    update({ lines: next });
    focus(index + texts.length - 1);
  }
  function drop(index: number) {
    update({
      lines:
        lines.length === 1 ? [blank()] : lines.filter((_, i) => i !== index),
    });
    focus(Math.max(0, index - 1));
  }
  const empty = !note.title.trim() && !lines.some((l) => l.text.trim());
  return (
    <form
      className="noteForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!empty) save(cleanNote(note));
      }}
    >
      <h2>{existing ? "Edit note" : "New note"}</h2>
      <input
        className="noteTitle"
        aria-label="Note title"
        maxLength={120}
        autoFocus
        value={note.title}
        onChange={(e) => update({ title: e.target.value })}
        placeholder="Title"
      />
      <div className="formats">
        {formats.map((f) => {
          const Icon = symbols[f];
          return (
            <button
              type="button"
              key={f}
              title={f === "Choice" ? "Select one option" : f}
              aria-pressed={format === f}
              onClick={() => {
                const next = {
                  ...note,
                  format: f,
                  lines: lines.length ? lines : [blank()],
                };
                update(
                  f === "Choice"
                    ? {
                        ...next,
                        lines: next.lines.map((l, i) => ({
                          ...l,
                          checked: i === lines.findIndex((x) => x.checked),
                        })),
                      }
                    : next,
                );
              }}
            >
              <Icon />
              {f}
            </button>
          );
        })}
      </div>
      {format === "Text" ? (
        <textarea
          aria-label="Note body"
          placeholder="Write your note…"
          value={lines.map((l) => l.text).join("\n")}
          onChange={(e) =>
            update({ lines: e.target.value.split("\n").map(blank) })
          }
        />
      ) : (
        <div ref={rows} className="editLines">
          {lines.map((l, i) => (
            <div key={i}>
              <Marker note={note} index={i} onChange={update} />
              <input
                type="text"
                aria-label={"Line " + (i + 1)}
                placeholder={format === "Choice" ? "Option" : "List item"}
                value={l.text}
                onChange={(e) =>
                  update({
                    lines: lines.map((x, j) =>
                      i === j ? { ...x, text: e.target.value } : x,
                    ),
                  })
                }
                onPaste={(e) => {
                  const parts = e.clipboardData.getData("text").split(/\r?\n/);
                  if (parts.length < 2) return;
                  e.preventDefault();
                  const field = e.currentTarget;
                  parts[0] =
                    l.text.slice(0, field.selectionStart ?? 0) + parts[0];
                  parts[parts.length - 1] += l.text.slice(
                    field.selectionEnd ?? 0,
                  );
                  const next = lines.slice();
                  next.splice(i, 1, ...parts.map(blank));
                  update({ lines: next });
                  focus(i + parts.length - 1);
                }}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    insert(i + 1);
                  }
                  if (e.key === "Backspace" && !l.text && i) {
                    e.preventDefault();
                    drop(i);
                  }
                }}
              />
              <button
                type="button"
                aria-label={"Remove line " + (i + 1)}
                onClick={() => drop(i)}
              >
                <X />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => insert(lines.length)}>
            <Plus />
            Add item
          </button>
        </div>
      )}
      <div className="noteColors">
        {tones.map((t) => (
          <button
            key={t}
            type="button"
            className={t}
            aria-label={t}
            aria-pressed={note.tone === t}
            onClick={() => update({ tone: t })}
          >
            <i>{note.tone === t && <Check />}</i>
          </button>
        ))}
        <button
          className="pin"
          type="button"
          aria-pressed={note.pinned}
          onClick={() => update({ pinned: !note.pinned })}
        >
          <Pin />
          {note.pinned ? "Pinned" : "Pin"}
        </button>
      </div>
      <div className="actions">
        {existing && (
          <button type="button" className="danger" onClick={remove}>
            <Trash2 />
            Delete
          </button>
        )}
        <button className="primary" disabled={empty}>
          Save note
        </button>
      </div>
    </form>
  );
}
