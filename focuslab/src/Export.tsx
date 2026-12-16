import { useState } from "react";
import { FileText, FileJson } from "lucide-react";
import { date, period, type View } from "./calendar";
import type { Data } from "./storage";
import { report } from "./report";

export function Export({
  data,
  anchor,
  view,
  today,
  name,
}: {
  data: Data;
  anchor: string;
  view: View;
  today: string;
  name: string;
}) {
  const [scope, choose] = useState(view);
  const [selected, select] = useState(anchor);
  const [identity, identify] = useState(false);
  const [ratings, include] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const days = period(selected, scope);
  const r = report(
    data,
    days,
    today,
    scope,
    ratings,
    identity ? name : undefined,
  );
  async function download(type: "pdf" | "json") {
    setBusy(true);
    fail("");
    try {
      const blob =
        type === "pdf"
          ? (await import("./pdf")).pdf(r)
          : new Blob([JSON.stringify(r, null, 2)], {
              type: "application/json",
            });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download =
        "Habitweft-" +
        r.from +
        (r.from === r.through ? "" : "-to-" + r.through) +
        "." +
        type;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch {
      fail(
        "Could not prepare this file. Try again or download the other format.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="options export">
      <h2>Export progress</h2>
      <div className="segments">
        {(["Day", "Week", "Month"] as const).map((v) => (
          <button key={v} aria-pressed={scope === v} onClick={() => choose(v)}>
            {v}
          </button>
        ))}
      </div>
      <label>
        {scope === "Month"
          ? "Month"
          : scope === "Week"
            ? "Choose a day in the week"
            : "Date"}
        <input
          type={scope === "Month" ? "month" : "date"}
          value={scope === "Month" ? selected.slice(0, 7) : selected}
          min={scope === "Month" ? "1900-01" : "1900-01-01"}
          max={scope === "Month" ? today.slice(0, 7) : today}
          onChange={(e) => {
            if (e.target.validity.valid && e.target.value)
              select(e.target.value + (scope === "Month" ? "-01" : ""));
          }}
        />
      </label>
      <p>
        {new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }).formatRange(date(r.from), date(r.through))}{" "}
        · {r.summary.done} of {r.summary.total} completed
      </p>
      <div>
        <label>
          <input
            type="checkbox"
            checked={identity}
            onChange={(e) => identify(e.target.checked)}
          />{" "}
          Include my name
        </label>
        <label>
          <input
            type="checkbox"
            checked={ratings}
            onChange={(e) => include(e.target.checked)}
          />{" "}
          Include mood and motivation
        </label>
      </div>
      <p>
        Both files include habit names and check-ins. The PDF shows charts and
        totals. JSON gives ChatGPT exact dates and individual records.
      </p>
      <button
        className="primary"
        disabled={busy}
        onClick={() => download("pdf")}
      >
        <FileText />
        {busy ? "Preparing…" : "Download PDF"}
      </button>
      <button disabled={busy} onClick={() => download("json")}>
        <FileJson />
        Download JSON
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
