import { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";
import type { Data } from "./storage";
import { detach, type Note, type Reminder } from "./organizer";
import { Notes, NoteForm } from "./Notes";
import { Reminders, ReminderForm, newReminder } from "./Reminders";

type Draft = { note: Note } | { reminder: Reminder };
type Props = {
  page: "Notes" | "Reminders";
  data: Data;
  save: (change: Partial<Data>) => boolean;
  now: number;
  warning: string;
  go: (page: "Notes" | "Reminders") => void;
};

function put<T extends { id: string }>(rows: T[], value: T) {
  return [value, ...rows.filter((row) => row.id !== value.id)];
}
export function Organizer({
  page,
  data: { notes, reminders },
  save,
  now,
  warning,
  go,
}: Props) {
  const [draft, set] = useState<Draft>();
  const dialog = useRef<HTMLDialogElement>(null);
  const modified = useRef(false);
  useEffect(() => {
    if (draft) dialog.current?.showModal();
    else dialog.current?.close();
    modified.current = false;
  }, [draft]);
  function close() {
    if (!modified.current || confirm("Discard unsaved changes?"))
      set(undefined);
  }
  const editNote = (note: Note) => set({ note });
  const editReminder = (reminder: Reminder) => set({ reminder });
  const saveNote = (note: Note) => save({ notes: put(notes, note) });
  const saveReminder = (reminder: Reminder) =>
    save({ reminders: put(reminders, reminder) });
  const dirty = () => {
    modified.current = true;
  };
  return (
    <>
      {page === "Notes" ? (
        <Notes
          notes={notes}
          reminders={reminders}
          edit={editNote}
          remind={(n) => editReminder(newReminder(n))}
          update={saveNote}
        />
      ) : (
        <Reminders
          items={reminders}
          notes={notes}
          now={now}
          edit={editReminder}
          note={editNote}
          update={saveReminder}
        />
      )}
      {warning && !draft && <p role="alert">{warning}</p>}
      <dialog
        ref={dialog}
        className="organizerDialog"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <button aria-label="Close editor" className="close" onClick={close}>
          <X />
        </button>
        {warning && <p role="alert">{warning}</p>}
        {draft &&
          ("note" in draft ? (
            <NoteForm
              original={draft.note}
              existing={notes.some((n) => n.id === draft.note.id)}
              dirty={dirty}
              save={(note) => {
                if (saveNote(note)) set(undefined);
              }}
              remove={() => {
                if (
                  confirm("Delete this note? Linked reminders will be kept.") &&
                  save({
                    notes: notes.filter((n) => n.id !== draft.note.id),
                    reminders: detach(reminders, draft.note.id),
                  })
                )
                  set(undefined);
              }}
            />
          ) : (
            <ReminderForm
              original={draft.reminder}
              existing={reminders.some((r) => r.id === draft.reminder.id)}
              notes={notes}
              dirty={dirty}
              save={(r) => {
                if (saveReminder(r)) {
                  set(undefined);
                  go("Reminders");
                }
              }}
              remove={() => {
                if (
                  confirm("Delete this reminder?") &&
                  save({
                    reminders: reminders.filter(
                      (r) => r.id !== draft.reminder.id,
                    ),
                  })
                )
                  set(undefined);
              }}
            />
          ))}
      </dialog>
    </>
  );
}
