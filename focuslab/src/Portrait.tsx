import { useMemo } from "react";
import { createAvatar } from "@dicebear/core";
import * as portrait from "@dicebear/notionists";
export default function Portrait({ seed }: { seed: string }) {
  const src = useMemo(
    () =>
      createAvatar(portrait, {
        seed,
        backgroundColor: ["dce7de", "dce4f1", "f6e5d8", "e8e2ed", "eee8d5"],
        scale: 100,
        gestureProbability: 0,
      }).toDataUri(),
    [seed],
  );
  return <img alt="" className="avatar" src={src} />;
}
