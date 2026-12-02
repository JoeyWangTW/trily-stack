// Satori-safe drawing primitives for the kit renderer: part bodies (inline SVG), sprue gates, runners, the "+N" bag.
// Both designs use these with their own theme; layouts live in taste.tsx and meme.tsx.
import type { CSSProperties } from "react";
import { STALE_NOTE, STALE_STYLE, ToolBadge } from "../shared";
import { ROLE_SCALE, charsFor, fitParts, nameFontSize, partsWidth, shapeFor, slotWidth, truncate, wrapLines, type Fitted, type KitPart, type KitRunner } from "./model";

export interface KitTheme {
  frame: string; // runner plastic
  frameEdge: string;
  part: string;
  partEdge: string;
  partShade: string;
  ink: string;
  muted: string;
  font: string;
  mono: string;
  tabInk: string;
  /** Text under a part showing its rig role (meme only). */
  roleNote?: (p: KitPart) => string;
  /** Tilt parts alternately (meme only). */
  tilt?: number;
  /** Per-runner plastic colour override. */
  runnerColor?: (index: number) => { frame: string; frameEdge: string; part: string; partEdge: string; partShade: string };
  bagLabel?: (n: number) => string;
  upper?: boolean;
}

const PATHS: Record<ReturnType<typeof shapeFor>, string> = {
  octagon: "M30 4 H70 L96 30 V70 L70 96 H30 L4 70 V30 Z",
  plate: "M6 8 H94 V38 H86 V62 H94 V92 H6 V62 H14 V38 H6 Z",
  shield: "M50 3 L93 17 V50 C93 73 74 89 50 97 C26 89 7 73 7 50 V17 Z",
  block: "M8 12 H92 V82 H62 V92 H38 V82 H8 Z",
  disc: "M50 3 A47 47 0 1 1 49.9 3 Z",
  card: "M6 18 H38 L46 8 H94 V92 H6 Z",
  tile: "M14 6 H86 Q94 6 94 14 V86 Q94 94 86 94 H14 Q6 94 6 86 V14 Q6 6 14 6 Z",
};

/** The plastic part: a bevelled vector body with the tool's decal sticker in the middle. */
export function PartBody({ part, size, color }: { part: KitPart; size: number; color: { part: string; partEdge: string; partShade: string } }) {
  const d = PATHS[shapeFor(part)];
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", top: 0, left: 0 }}>
        <path d={d} fill={color.partShade} transform="translate(2.5 3)" />
        <path d={d} fill={color.part} stroke={color.partEdge} strokeWidth={2.5} />
        <path d={d} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={2} transform="translate(13 13) scale(0.74)" />
        {shapeFor(part) === "block" ? <path d="M18 70 H40 M18 75 H40 M60 70 H82 M60 75 H82" stroke={color.partEdge} strokeWidth={2} /> : null}
      </svg>
      <div style={{ display: "flex", position: "relative" }}>
        <ToolBadge tool={part.tool} name={part.name} size={Math.round(size * 0.44)} radius={Math.round(size * 0.08)} />
      </div>
    </div>
  );
}

function plastic(theme: KitTheme, index: number) {
  return theme.runnerColor?.(index) ?? { frame: theme.frame, frameEdge: theme.frameEdge, part: theme.part, partEdge: theme.partEdge, partShade: theme.partShade };
}

function partMetrics(part: KitPart, s: number, theme: KitTheme) {
  const w = slotWidth(part.role, s);
  const body = Math.round(78 * ROLE_SCALE[part.role] * s);
  const gateH = Math.round(14 * s) + Math.round((78 - 78 * ROLE_SCALE[part.role]) * s * 0.25);
  const ratio = theme.upper ? 0.76 : 0.62;
  const name = theme.upper ? part.name.toUpperCase() : part.name;
  const fs = nameFontSize(name, w - 8 * s, Math.max(9, Math.round(13.5 * s * (0.85 + ROLE_SCALE[part.role] * 0.15))), ratio);
  const vfs = Math.max(8, Math.round(11 * s));
  const lines = wrapLines(name, charsFor(w - 8 * s, fs, ratio), 2);
  const version = part.version ? `Ver. ${truncate(part.version, charsFor(w - 6 * s, vfs, 0.66) - 5)}` : undefined;
  const note = part.stale ? STALE_NOTE : s >= 0.6 ? theme.roleNote?.(part) : undefined;
  const height = gateH + body + 5 * s + lines.length * fs * 1.15 + (version ? 2 * s + vfs * 1.25 : 0) + (note ? 2 * s + vfs * 1.25 : 0);
  return { w, body, gateH, fs, vfs, lines, version, note, height };
}

/** Estimated rendered height of a stacked runner, used to pick a scale that fits fixed-size formats. */
export function runnerHeight(runner: KitRunner, fitted: Fitted, s: number, theme: KitTheme, finePrint = true): number {
  const parts = Math.max(...fitted.shown.map((p) => partMetrics(p, s, theme).height), fitted.overflow ? 100 * s : 0);
  const fine = finePrint && (runner.spec.length || runner.roles.length > 1) ? 6 * s + Math.max(8, Math.round(10 * s)) * 1.3 : 0;
  return 2 * Math.max(3, Math.round(6 * s)) + Math.max(parts + 8 * s + fine, 70 * s);
}

/** Largest scale ≤ max at which all stacked runners fit `height` (each re-fitted to `width`). */
export function fitStack(runners: KitRunner[], width: number, height: number, gap: number, theme: KitTheme, max: number, finePrint = true): { s: number; fitted: Fitted[] } {
  let s = max;
  for (;;) {
    const fitted = runners.map((r) => fitParts(r.parts, width - tabWidth(s) - frameOverhead(s), s));
    const h = runners.reduce((a, r, i) => a + runnerHeight(r, fitted[i]!, s, theme, finePrint), 0) + gap * (runners.length - 1);
    if (h <= height || s <= 0.4) return { s, fitted };
    s = Math.round((s - 0.02) * 100) / 100;
  }
}

/** One numbered part hanging from the runner by a gate. */
export function PartSlot({ part, s, theme, index, runnerIndex }: { part: KitPart; s: number; theme: KitTheme; index: number; runnerIndex: number }) {
  const { w, body, gateH, fs, vfs, lines, version, note } = partMetrics(part, s, theme);
  const c = plastic(theme, runnerIndex);
  const tilt = theme.tilt ? (index % 2 ? theme.tilt : -theme.tilt) : 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: w, flexShrink: 0, ...(part.stale ? STALE_STYLE : {}) }}>
      <div style={{ display: "flex", position: "relative", width: w, height: gateH, justifyContent: "center" }}>
        <div style={{ display: "flex", width: Math.max(2, Math.round(4 * s)), height: gateH, background: c.frame }} />
        <div style={{ display: "flex", position: "absolute", left: w / 2 + 5 * s, top: 0, fontFamily: theme.mono, fontSize: Math.max(8, Math.round(10 * s)), color: theme.muted, fontWeight: 700 }}>
          {part.code}
        </div>
      </div>
      <div style={{ display: "flex", transform: tilt ? `rotate(${tilt}deg)` : undefined }}>
        <PartBody part={part} size={body} color={c} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: Math.round(5 * s), width: w - 6 * s }}>
        {lines.map((l, i) => (
          <div key={i} style={{ display: "flex", fontFamily: theme.font, fontSize: fs, lineHeight: 1.15, fontWeight: 700, color: theme.ink, textAlign: "center", whiteSpace: "nowrap", letterSpacing: theme.upper ? 0.4 : 0 }}>
            {l}
          </div>
        ))}
        {version ? (
          <div style={{ display: "flex", marginTop: Math.round(2 * s), fontFamily: theme.mono, fontSize: vfs, color: theme.muted, whiteSpace: "nowrap" }}>
            {version}
          </div>
        ) : null}
        {note ? <div style={{ display: "flex", marginTop: Math.round(2 * s), fontFamily: theme.mono, fontSize: vfs, color: theme.muted, fontStyle: "italic", whiteSpace: "nowrap" }}>{note}</div> : null}
      </div>
    </div>
  );
}

/** Spare parts bag for collapsed parts ("+N"). */
export function Bag({ n, s, theme, runnerIndex, letter }: { n: number; s: number; theme: KitTheme; runnerIndex: number; letter: string }) {
  const c = plastic(theme, runnerIndex);
  const size = Math.round(58 * s);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 86 * s, flexShrink: 0, paddingTop: Math.round(18 * s) }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size * 1.12,
          borderRadius: Math.round(6 * s),
          border: `${Math.max(1, Math.round(1.5 * s))}px dashed ${c.partEdge}`,
          background: "rgba(255,255,255,0.35)",
          fontFamily: theme.font,
          fontSize: Math.round(20 * s),
          fontWeight: 800,
          color: theme.ink,
        }}
      >
        {`+${n}`}
      </div>
      <div style={{ display: "flex", marginTop: Math.round(5 * s), fontFamily: theme.mono, fontSize: Math.max(8, Math.round(10 * s)), color: theme.muted, textAlign: "center" }}>
        {theme.bagLabel ? theme.bagLabel(n) : `${letter} bag`}
      </div>
    </div>
  );
}

/** Frame overhead (borders + padding) around the parts row, at scale s. */
export const frameOverhead = (s: number) => Math.round(2 * 6 * s + 2 * 12 * s);
export const tabWidth = (s: number) => Math.round(78 * s);

/**
 * A runner: grey frame, letter tab, parts hanging from the top rail.
 * `tab="left"` for stacked runners, `tab="top"` for sections of a horizontal spread (banner).
 */
export function Runner({
  runner,
  fitted,
  s,
  theme,
  index,
  tab = "left",
  width,
  finePrint = true,
  style,
}: {
  runner: KitRunner;
  fitted: Fitted;
  s: number;
  theme: KitTheme;
  index: number;
  tab?: "left" | "top";
  width?: number;
  finePrint?: boolean;
  style?: CSSProperties;
}) {
  const c = plastic(theme, index);
  const b = Math.max(3, Math.round(6 * s));
  const label = theme.upper ? runner.label.toUpperCase() : runner.label;
  const inner = partsWidth(fitted, s);
  const fpSize = Math.max(8, Math.round(10 * s));
  const fpWidth = (width ?? inner + frameOverhead(s) + tabWidth(s)) - (tab === "left" ? tabWidth(s) : 0) - 2 * b - 16 * s;
  const fine = [runner.roles.length > 1 ? runner.roles.map((r) => `${r.from === r.to ? r.from : `${r.from}–${r.to}`} ${r.role.replace("_", " ")}`).join(" · ") : "", ...runner.spec]
    .filter(Boolean)
    .join("  ·  ");
  const tabEl =
    tab === "left" ? (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: tabWidth(s), flexShrink: 0, borderRight: `${b}px solid ${c.frame}`, padding: `0 ${Math.round(4 * s)}px` }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: Math.round(40 * s), height: Math.round(40 * s), borderRadius: Math.round(20 * s), background: c.frame, color: theme.tabInk, fontFamily: theme.font, fontWeight: 800, fontSize: Math.round(24 * s) }}>
          {runner.letter}
        </div>
        <div style={{ display: "flex", marginTop: Math.round(6 * s), fontFamily: theme.mono, fontSize: Math.max(8, Math.round(10 * s)), color: theme.muted, textAlign: "center", lineHeight: 1.15 }}>
          {truncate(label, 16)}
        </div>
      </div>
    ) : (
      <div style={{ display: "flex", alignItems: "center", padding: `${Math.round(4 * s)}px ${Math.round(8 * s)}px`, borderBottom: `${b}px solid ${c.frame}` }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: Math.round(30 * s), height: Math.round(30 * s), borderRadius: Math.round(15 * s), background: c.frame, color: theme.tabInk, fontFamily: theme.font, fontWeight: 800, fontSize: Math.round(18 * s) }}>
          {runner.letter}
        </div>
        <div style={{ display: "flex", marginLeft: Math.round(8 * s), fontFamily: theme.mono, fontSize: Math.max(9, Math.round(11 * s)), color: theme.muted }}>
          {truncate(label, charsFor((width ?? 200) - 60 * s, Math.max(9, Math.round(11 * s)), 0.62))}
        </div>
      </div>
    );
  return (
    <div
      style={{
        display: "flex",
        flexDirection: tab === "left" ? "row" : "column",
        border: `${b}px solid ${c.frame}`,
        borderRadius: Math.round(12 * s),
        boxShadow: `inset 0 0 0 1px ${c.frameEdge}, 0 0 0 1px ${c.frameEdge}`,
        ...(width ? { width } : {}),
        ...style,
      }}
    >
      {tabEl}
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: `0 ${Math.round(12 * s)}px ${Math.round(8 * s)}px` }}>
        <div style={{ display: "flex", flexDirection: "row", alignItems: "flex-start", justifyContent: tab === "top" ? "center" : "flex-start" }}>
          {fitted.shown.map((p, i) => (
            <PartSlot key={p.code} part={p} s={s} theme={theme} index={i} runnerIndex={index} />
          ))}
          {fitted.overflow > 0 ? <Bag n={fitted.overflow} s={s} theme={theme} runnerIndex={index} letter={runner.letter} /> : null}
        </div>
        {finePrint && fine ? (
          <div style={{ display: "flex", marginTop: Math.round(6 * s), fontFamily: theme.mono, fontSize: fpSize, color: theme.muted, letterSpacing: 0.3 }}>
            {truncate(fine.toUpperCase(), charsFor(fpWidth, fpSize, 0.62))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
