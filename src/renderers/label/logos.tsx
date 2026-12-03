// Large-logo layouts for the label (lab alternatives). "a" = text label + a side column of big logos grouped by category,
// "b" = text label + an INGREDIENTS grid of big logo tiles. "current" is the shipped label and stays the default everywhere else.
import type { CSSProperties } from "react";
import type { PartView, StackView } from "@/core/types";
import { Col, Row, STALE_STYLE, ToolBadge, isMethodItem, isStalePart } from "../shared";
import { clip, ingredientParts } from "./model";

export type LogoLayout = "current" | "a" | "b";
export const LOGO_LAYOUTS: LogoLayout[] = ["current", "a", "b"];
export const LOGO_LAYOUT_NAME: Record<LogoLayout, string> = { current: "Current", a: "A · side logos", b: "B · logo grid" };

export interface LogoGroup {
  key: string;
  label: string;
  /** Every tool in the category, across all rigs, deduped. */
  tools: PartView[];
  /** Method / free-text items (no product logo). */
  methods: PartView[];
}

/** Tools per category, for the side column. Attribute values (client, mode, runs on) are left out; methods carry no logo. */
export function logoGroups(view: StackView): LogoGroup[] {
  return view.slots
    .map((s) => {
      const seen = new Set<string>();
      const tools: PartView[] = [];
      const methods: PartView[] = [];
      for (const r of s.rigs)
        for (const p of r.parts) {
          if (seen.has(p.label)) continue;
          if (p.tool) tools.push(p);
          else if (isMethodItem(p)) methods.push(p);
          else continue;
          seen.add(p.label);
        }
      return { key: s.key, label: s.label, tools, methods };
    })
    .filter((g) => g.tools.length + g.methods.length > 0);
}

/** Ingredients split into logo tiles (tools, heaviest first) and logo-less items (methods). */
export function ingredientTiles(view: StackView): { tools: PartView[]; methods: PartView[] } {
  const all = ingredientParts(view);
  return { tools: all.filter((p) => p.tool), methods: all.filter((p) => !p.tool) };
}

/**
 * Fit groups into `rows` rows of `perRow` tiles: every group with tools gets a row, extra rows go to the biggest groups.
 * When a group still overflows, its last tile becomes "+N".
 */
export function budgetGroups(groups: LogoGroup[], rows: number, perRow: number): (LogoGroup & { shown: PartView[]; hidden: number })[] {
  const need = groups.map((g) => Math.ceil(g.tools.length / perRow));
  const got = need.map((n) => Math.min(n, 1));
  let left = rows - got.reduce((a, b) => a + b, 0);
  while (left > 0) {
    let best = -1;
    for (let i = 0; i < groups.length; i++) if (got[i]! < need[i]! && (best < 0 || need[i]! - got[i]! > need[best]! - got[best]!)) best = i;
    if (best < 0) break;
    got[best]!++;
    left--;
  }
  return groups.map((g, i) => {
    const cap = got[i]! * perRow;
    if (g.tools.length <= cap) return { ...g, shown: g.tools, hidden: 0 };
    return { ...g, shown: g.tools.slice(0, Math.max(0, cap - 1)), hidden: g.tools.length - Math.max(0, cap - 1) };
  });
}

export interface TileStyle {
  logo: number;
  width: number;
  nameSize: number;
  /** Characters per name line; by default derived from the tile width. */
  nameMax?: number;
  /** Name lines under the logo (default 2). */
  lines?: number;
  radius?: number;
  /** Box around the logo (meme stickers, taste tiles). */
  box?: CSSProperties;
  name?: CSSProperties;
  upper?: boolean;
}

/** Characters that fit on one name line of a tile. */
export function tileChars(t: TileStyle): number {
  return t.nameMax ?? Math.max(4, Math.floor(t.width / (t.nameSize * (t.upper ? 0.74 : 0.52))));
}

/** Greedy word wrap into at most `lines` lines of `per` characters; whatever is left is cut with an ellipsis on the last line. */
export function wrapName(label: string, per: number, lines: number): string {
  const out: string[] = [];
  let cur = "";
  const words = label.trim().split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= per) { cur = next; continue; }
    if (cur) out.push(clip(cur, per));
    cur = w;
    if (out.length === lines - 1) {
      cur = clip(words.slice(i).join(" "), per);
      break;
    }
  }
  if (cur) out.push(out.length < lines ? clip(cur, per) : cur);
  return out.slice(0, lines).join(" ");
}

/** Height of one row of tiles, names included. */
export function tileRowHeight(t: TileStyle, rowGap: number): number {
  const box = typeof t.box?.height === "number" ? t.box.height : t.logo;
  return box + 6 + Math.round(t.nameSize * 1.15) * (t.lines ?? 2) + rowGap;
}

/** Fit category blocks (head + rows of tiles) into a fixed height: drop trailing categories that can't get a row, then budget rows. */
export function fitGroups(groups: LogoGroup[], perRow: number, height: number | undefined, rowH: number, headH: number) {
  if (!height) return { groups: budgetGroups(groups, 999, perRow), dropped: 0 };
  let keep = groups;
  while (keep.length > 1 && keep.length * (headH + rowH) > height) keep = keep.slice(0, -1);
  const rows = Math.max(keep.length, Math.floor((height - keep.length * headH) / rowH));
  return { groups: budgetGroups(keep, rows, perRow), dropped: groups.length - keep.length };
}

/** A big logo with the tool name under it. Stale tools fade (logo included) and get a dagger. */
export function LogoTile({ part, t, rotate = 0, style }: { part: PartView; t: TileStyle; rotate?: number; style?: CSSProperties }) {
  const stale = isStalePart(part);
  // Centered lines (two by default), so "Claude Opus 5.5" reads in full; a single long word is clipped, never cut by the tile edge.
  const lines = t.lines ?? 2;
  const per = tileChars(t);
  // The dagger needs one character of room on the last line.
  const name = stale ? `${wrapName(part.label, per - 1, lines)}†` : wrapName(part.label, per, lines);
  const lineH = Math.round(t.nameSize * 1.15);
  return (
    <div
      data-logo-tile={part.label}
      data-stale={stale ? "true" : undefined}
      style={{ display: "flex", flexDirection: "column", width: t.width, alignItems: "center", flexShrink: 0, ...(rotate ? { transform: `rotate(${rotate}deg)` } : {}), ...(stale ? STALE_STYLE : {}), ...style }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", ...t.box }}>
        <ToolBadge tool={part.tool} name={part.label} size={t.logo} radius={t.radius ?? Math.round(t.logo / 5)} />
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          width: t.width,
          marginTop: 6,
          fontSize: t.nameSize,
          lineHeight: `${lineH}px`,
          height: lineH * lines,
          textAlign: "center",
          overflow: "hidden",
          ...(t.upper ? { textTransform: "uppercase" } : {}),
          ...t.name,
        }}
      >
        {name}
      </div>
    </div>
  );
}

/** "+N" placeholder in the size of a tile. */
export function MoreTile({ n, t, style, textStyle }: { n: number; t: TileStyle; style?: CSSProperties; textStyle?: CSSProperties }) {
  return (
    <Col style={{ width: t.width, alignItems: "center", flexShrink: 0, ...style }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: t.logo,
          height: t.logo,
          fontSize: Math.round(t.logo * 0.32),
          fontWeight: 800,
          ...t.box,
          ...textStyle,
        }}
      >
        {`+${n}`}
      </div>
      <div style={{ display: "flex", marginTop: 6, fontSize: t.nameSize, lineHeight: 1.15 }}>more</div>
    </Col>
  );
}

/** Wrapping rows of tiles; `rotate` gives meme stickers their slight tilt. */
export function TileRow({ parts, hidden = 0, t, gap, rowGap, rotate, moreStyle, moreText }: {
  parts: PartView[];
  hidden?: number;
  t: TileStyle;
  gap: number;
  rowGap: number;
  rotate?: (i: number) => number;
  moreStyle?: CSSProperties;
  moreText?: CSSProperties;
}) {
  return (
    // The negative right margin absorbs the last tile's gap, so `n` tiles fit in n * width + (n - 1) * gap.
    <Row style={{ flexWrap: "wrap", alignItems: "flex-start", marginRight: -gap }}>
      {parts.map((p, i) => (
        <LogoTile key={p.label} part={p} t={t} rotate={rotate?.(i) ?? 0} style={{ marginRight: gap, marginBottom: rowGap }} />
      ))}
      {hidden > 0 ? <MoreTile n={hidden} t={t} style={{ marginRight: gap, marginBottom: rowGap, ...moreStyle }} textStyle={moreText} /> : null}
    </Row>
  );
}

/** Methods have no product logo: they are listed as plain text after the tiles. */
export function methodLine(methods: PartView[], max = 4, each = 22): string {
  const shown = methods.slice(0, max).map((p) => `${clip(p.label, each)}${isStalePart(p) ? "†" : ""}`);
  return `${shown.join(", ")}${methods.length > max ? ` +${methods.length - max}` : ""}`;
}
