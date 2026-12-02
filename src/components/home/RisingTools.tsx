"use client";
// Home "Rising right now" strip: a wrapping chip row, capped with a "+N more" toggle.
import { useState } from "react";

export interface RisingTool {
  id: string;
  name: string;
  /** How many curated current stacks use the tool (0 = rising, but nobody listed runs it yet). */
  count: number;
}

export const RISING_CAP = 12;

/** Every chip carries a secondary label: the stack count, or "trending" when no listed stack uses it yet. */
export function risingLabel(count: number): string {
  return count > 0 ? `× ${count}` : "trending";
}

const chip: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 999,
  background: "#fff", border: "1px solid #e4e4dc", fontSize: 14, whiteSpace: "nowrap",
};

export function RisingTools({ tools }: { tools: RisingTool[] }) {
  const [open, setOpen] = useState(false);
  const shown = open ? tools : tools.slice(0, RISING_CAP);
  const hidden = tools.length - shown.length;
  return (
    <ul style={{ display: "flex", flexWrap: "wrap", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
      {shown.map((t) => (
        <li key={t.id} style={chip} title={t.count > 0 ? `Used in ${t.count} stack${t.count === 1 ? "" : "s"} below` : "Rising, not in a listed stack yet"}>
          <span style={{ color: "#11632f", fontWeight: 700 }} aria-hidden>↑</span>
          <span>{t.name}</span>
          <span style={{ fontSize: 12, color: t.count > 0 ? "#666" : "#999", fontStyle: t.count > 0 ? "normal" : "italic" }}>{risingLabel(t.count)}</span>
        </li>
      ))}
      {(hidden > 0 || open) && tools.length > RISING_CAP && (
        <li style={{ display: "flex" }}>
          <button type="button" onClick={() => setOpen(!open)}
            style={{ ...chip, font: "inherit", fontSize: 14, cursor: "pointer", background: "transparent", borderStyle: "dashed", color: "#555" }}>
            {open ? "Show less" : `+${hidden} more`}
          </button>
        </li>
      )}
    </ul>
  );
}
