import { useLayoutEffect, useRef, useState } from "react";
import type { View } from "./calendar";

const phone = matchMedia("(max-width: 660px)");
const tablet = matchMedia("(max-width: 1150px), (pointer: coarse)");

function preferred(): View {
  return phone.matches ? "Day" : tablet.matches ? "Week" : "Month";
}

// Only adapt the initial view. A manual choice should survive rotation or split screen.
export function useTrackerView() {
  const [automatic, setAutomatic] = useState(preferred);
  const [choice, choose] = useState<View>();
  useLayoutEffect(() => {
    const sync = () => setAutomatic(preferred());
    const queries = [phone, tablet];
    queries.forEach((q) => q.addEventListener("change", sync));
    sync();
    return () => queries.forEach((q) => q.removeEventListener("change", sync));
  }, []);
  return [choice ?? automatic, choose] as const;
}

// Center the selected day within the space left by the frozen habit names.
export function useDateScroll(
  anchor: string,
  view: View,
  insights: boolean,
  size: string,
) {
  const table = useRef<HTMLDivElement>(null);
  const [reset, refresh] = useState(0);
  useLayoutEffect(() => {
    const box = table.current;
    if (!box) return;
    const selected = box.querySelector<HTMLElement>(
      '[data-day="' + anchor + '"]',
    );
    const frozen = box.querySelector<HTMLElement>("thead th");
    if (!selected || !frozen) return;
    function center() {
      if (!box || !selected || !frozen) return;
      const offset =
        selected.offsetLeft +
        (selected.offsetWidth - box.clientWidth - frozen.offsetWidth) / 2;
      box.scrollLeft = Math.max(0, offset);
    }
    center();
    const observer = new ResizeObserver(center);
    observer.observe(box);
    return () => observer.disconnect();
  }, [anchor, view, insights, size, reset]);
  return [table, () => refresh((n) => n + 1)] as const;
}
