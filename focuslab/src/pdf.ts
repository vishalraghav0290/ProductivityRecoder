import { jsPDF } from "jspdf";
import type { Report } from "./report";
import { date } from "./calendar";

const ink = "#202b30",
  muted = "#556568",
  green = "#18684f",
  rule = "#dbe4e0",
  light = "#edf3f0";
const percent = (n: number | null) => (n === null ? "—" : n + "%");
const short = (d: string) =>
  date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const full = (d: string) =>
  date(d).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

// Draw vector text and charts. Let the browser shape labels outside Helvetica's
// character set (e.g. Devanagari), keeping their original text in JSON exports.
export function pdf(r: Report) {
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const left = 40,
    right = 555,
    width = right - left;
  doc.setProperties({
    title: "Habit report • " + r.from + " to " + r.through,
    creator: "Habitweft",
  });
  function text(
    value: string | number,
    x: number,
    y: number,
    size = 10,
    color = ink,
    bold = false,
    align: "left" | "right" | "center" = "left",
  ) {
    doc
      .setTextColor(color)
      .setFont("helvetica", bold ? "bold" : "normal")
      .setFontSize(size)
      .text(String(value), x, y, { align });
  }
  function label(str: string, x: number, y: number, max: number, size = 11) {
    const value = str.replace(/[\u0000-\u001f\u007f]/g, " ");
    if (/^[\x20-\x7e]+$/.test(value)) {
      doc.setFont("helvetica", "bold").setFontSize(size);
      if (doc.getTextWidth(value) <= max) {
        text(value, x, y, size, ink, true);
        return;
      }
      const lines = doc.splitTextToSize(value, max) as string[];
      text(lines[0], x, y - 5, size, ink, true);
      text(
        lines.slice(1).join(" "),
        x,
        y + 7,
        Math.min(
          size,
          (size * max) / doc.getTextWidth(lines.slice(1).join(" ")),
        ),
        ink,
        true,
      );
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = max * 4;
    canvas.height = size * 8;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(4, 4);
    ctx.font = "600 " + size + 'px "DM Sans Variable",sans-serif';
    ctx.fillStyle = ink;
    ctx.fillText(value, 0, size * 1.25, max);
    doc.addImage(canvas, "PNG", x, y - size * 1.25, max, size * 2);
  }
  function line(y: number) {
    doc.setDrawColor(rule).setLineWidth(0.65).line(left, y, right, y);
  }
  function heading() {
    text("Habitweft", left, 40, 13, ink, true);
    text("HABIT REPORT", right, 40, 9, muted, true, "right");
    line(54);
  }
  function next() {
    doc.addPage();
    heading();
    text(
      full(r.from) + (r.through === r.from ? "" : "  —  " + full(r.through)),
      left,
      78,
      11,
      muted,
    );
  }
  heading();
  const title =
    r.view === "Month"
      ? date(r.from).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        })
      : r.view === "Week"
        ? short(r.from) + " – " + full(r.through)
        : full(r.from);
  text(title, left, 99, 26, ink, true);
  if (r.name) label(r.name, 335, 98, 220);
  text(
    r.through < r.periodEnd
      ? "Through " +
          full(r.through) +
          "  /  Current " +
          r.view.toLowerCase() +
          " in progress"
      : "Completed check-ins for this " + r.view.toLowerCase(),
    left,
    121,
    11,
    muted,
  );
  const { done, total, rate } = r.summary;
  const flexible = r.habits.some((row) => row.weeklyGoals);
  doc.setFillColor(light).roundedRect(left, 142, width, 78, 9, 9, "F");
  [
    [percent(rate), "Completion"],
    [
      done + " / " + total,
      flexible ? "Checks toward goals" : "Scheduled checks done",
    ],
    [r.perfectDays + " / " + r.trackedDays, "Days at 100%"],
  ].forEach(([value, caption], i) => {
    text(value, left + 17 + 162 * i, 177, 21, i ? ink : green, true);
    text(caption, left + 17 + 162 * i, 199, 10, muted);
  });
  let y = 255;
  if (r.view !== "Day") {
    text("Daily completion", left, y, 14, ink, true);
    text(
      flexible
        ? "Flexible days count here only when checked. Weekly totals cap credit at the goal."
        : "Each bar shows the share of scheduled habits completed.",
      left,
      y + 17,
      10,
      muted,
    );
    const base = y + 133,
      h = 95,
      start = left + 35,
      step = (right - start) / r.daily.length;
    for (const n of [0, 50, 100]) {
      const py = base - (h * n) / 100;
      text(n + "%", left, py + 3, 9, muted);
      doc.setDrawColor(rule).setLineWidth(0.55).line(start, py, right, py);
    }
    r.daily.forEach((p, i) => {
      const x = start + (i + 0.5) * step,
        b = Math.min(26, step * 0.62);
      if (p.rate === null) text("–", x, base - 4, 9, muted, false, "center");
      else {
        const height = Math.max(1.5, (h * p.rate) / 100);
        doc.setFillColor(green).rect(x - b / 2, base - height, b, height, "F");
      }
      text(
        r.view === "Week" ? short(p.date) : date(p.date).getDate(),
        x,
        base + 14,
        8,
        muted,
        false,
        "center",
      );
    });
    y = base + 49;
  } else if (r.ratingScale) {
    const d = r.daily[0];
    text("Daily ratings", left, y, 14, ink, true);
    text(
      "Mood   " +
        (d.mood ?? "—") +
        " / 5                     Motivation   " +
        (d.motivation ?? "—") +
        " / 5",
      left,
      y + 21,
      11,
    );
    y += 57;
  }
  function tableHeading() {
    text("By habit", left, y, 14, ink, true);
    text("Done / due", 439, y, 10, muted, false, "right");
    text("Rate", right, y, 10, muted, false, "right");
    line(y + 11);
    y += 33;
  }
  tableHeading();
  if (!r.habits.length) text("No habits in this period.", left, y, 11, muted);
  for (const row of r.habits) {
    if (y > 742) {
      next();
      y = 113;
      tableHeading();
    }
    label(row.name, left, y, 274);
    const targets = [...new Set(row.weeklyGoals?.map((g) => g.target))];
    if (targets.length)
      text(
        targets.length === 1 ? "Any " + targets[0] + "/wk" : "Flexible",
        380,
        y,
        9,
        muted,
        false,
        "right",
      );
    text(row.done + " / " + row.total, 439, y, 11, ink, false, "right");
    text(percent(row.rate), right, y, 11, green, true, "right");
    doc.setFillColor(light).rect(451, y - 7, 55, 5, "F");
    if (row.rate)
      doc.setFillColor(green).rect(451, y - 7, (55 * row.rate) / 100, 5, "F");
    const dates = row.completed
      .map((d) => (r.view === "Month" ? date(d).getDate() : short(d)))
      .join(", ");
    text(
      dates
        ? "Completed on " + dates
        : row.total
          ? "No checks recorded"
          : "No scheduled days",
      left,
      y + 17,
      9,
      muted,
    );
    line(y + 26);
    y += 46;
  }
  if (r.view !== "Day") {
    next();
    text("Daily log", left, 117, 22, ink, true);
    text(
      r.ratingScale
        ? "Ratings use a 1–5 scale. A dash means no rating or no scheduled habits."
        : "A dash means no habits were scheduled. Unchecked includes any open checks today.",
      left,
      138,
      10,
      muted,
    );
    const columns = r.ratingScale
      ? [40, 188, 267, 351, 438, 555]
      : [40, 247, 351, 450, 555];
    const header = [
      "Date",
      "Done",
      "Due",
      "Rate",
      ...(r.ratingScale ? ["Mood", "Motivation"] : ["Unchecked"]),
    ];
    header.forEach((v, i) =>
      text(v, columns[i], 169, 10, muted, true, i ? "right" : "left"),
    );
    line(179);
    const stride = r.daily.length > 23 ? 18.4 : 24;
    r.daily.forEach((d, i) => {
      const baseline = 193 + i * stride;
      const values = [
        date(d.date).toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
        d.done,
        d.total,
        percent(d.rate),
        ...(r.ratingScale
          ? [d.mood ?? "—", d.motivation ?? "—"]
          : [d.total - d.done]),
      ];
      values.forEach((v, j) =>
        text(
          v,
          columns[j],
          baseline,
          10,
          j === 3 ? green : ink,
          j === 3,
          j ? "right" : "left",
        ),
      );
      line(baseline + 5);
    });
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    line(785);
    text(
      flexible
        ? "Weekly targets reset Monday. Any unfilled slots count in the month containing Sunday."
        : "Completion = checks done / scheduled checks. Rest days and future dates are excluded.",
      left,
      804,
      9,
      muted,
    );
    text(i + " / " + pages, right, 804, 9, muted, true, "right");
  }
  return doc.output("blob");
}
