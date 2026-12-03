// Chart-row values shared by both label tones: a tool's logo sits inline, left of its name; enums and methods stay plain type.
import type { CSSProperties } from "react";
import type { PartView } from "@/core/types";
import { STALE_STYLE, ToolBadge, isStalePart } from "../shared";

/** One value in a facts row. Only real tools get a logo (letter badge if the file is missing); stale parts fade, logo included. `logo` 0 = text only. */
export function ChartPart({ part, text, logo, style }: { part: PartView; text: string; logo: number; style?: CSSProperties }) {
  const stale = isStalePart(part);
  return (
    <div
      data-chart-part={part.label}
      data-stale={stale ? "true" : undefined}
      style={{ display: "flex", flexDirection: "row", alignItems: "center", flexShrink: 0, ...(stale ? STALE_STYLE : {}), ...style }}
    >
      {part.tool && logo > 0 ? (
        <div style={{ display: "flex", marginRight: Math.round(logo * 0.35) }}>
          <ToolBadge tool={part.tool} name={part.label} size={logo} radius={Math.round(logo / 5)} />
        </div>
      ) : null}
      <div style={{ display: "flex", whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
}
