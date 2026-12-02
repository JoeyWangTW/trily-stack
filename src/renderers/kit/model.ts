// Kit model: turns a StackView into runners (one per slot) of numbered parts, plus fit/truncation helpers.
// Pure functions only, so both designs and the tests share the same numbering and collapsing rules.
import type { Format, PartView, RoleId, StackView, ToolView } from "@/core/types";
import { isMethodItem, isStalePart } from "../shared";

export interface KitPart {
  code: string; // "A1"
  name: string;
  version?: string;
  tool?: ToolView;
  facet: string;
  role: RoleId;
  /** Carried forward and not confirmed for a long time. */
  stale?: boolean;
}

export interface KitRunner {
  letter: string;
  key: string;
  label: string;
  parts: KitPart[];
  /** Non-tool facet values, printed as fine print ("client: CLI"). */
  spec: string[];
  roles: { role: RoleId; from: string; to: string }[];
}

export const ROLE_SCALE: Record<RoleId, number> = { primary: 1, secondary: 0.8, specific_tasks: 0.66 };

/** Part label is `name + " " + version`; split it back so the version can be printed beside the part. */
export function splitLabel(p: PartView): { name: string; version?: string } {
  const n = p.tool?.name;
  if (n && p.label.length > n.length + 1 && p.label.startsWith(`${n} `)) return { name: n, version: p.label.slice(n.length + 1) };
  return { name: p.label };
}

const FACET_NAME: Record<string, string> = { runs_on: "runs on", input_device: "input", shared_across_agents: "shared", methods: "method" };

export function buildRunners(view: StackView): KitRunner[] {
  const out: KitRunner[] = [];
  for (const slot of view.slots) {
    const letter = String.fromCharCode(65 + out.length);
    const parts: KitPart[] = [];
    const loose: KitPart[] = [];
    const spec = new Map<string, string[]>();
    const seen = new Set<string>();
    for (const rig of slot.rigs)
      for (const p of rig.parts) {
        if (seen.has(p.label)) continue;
        seen.add(p.label);
        const { name, version } = splitLabel(p);
        const part: KitPart = { code: "", name, version, tool: p.tool, facet: p.facet, role: rig.role, ...(isStalePart(p) ? { stale: true } : {}) };
        if (p.tool) parts.push(part);
        else {
          if (isMethodItem(p)) loose.push(part);
          const k = FACET_NAME[p.facet] ?? p.facet.replace(/_/g, " ");
          spec.set(k, [...(spec.get(k) ?? []), p.label]);
        }
      }
    // A slot with no tools (e.g. memory methods only) still gets parts: its methods become blank parts,
    // and its attributes ("shared: yes") stay fine print.
    const final = parts.length ? parts : loose;
    if (!final.length) continue; // empty slots never render
    final.forEach((p, i) => (p.code = `${letter}${i + 1}`));
    const roles: KitRunner["roles"] = [];
    for (const p of final) {
      const last = roles[roles.length - 1];
      if (last && last.role === p.role) last.to = p.code;
      else roles.push({ role: p.role, from: p.code, to: p.code });
    }
    out.push({
      letter,
      key: slot.key,
      label: slot.label,
      parts: final,
      spec: [...spec].filter(([k]) => parts.length || k !== FACET_NAME.methods).map(([k, v]) => `${k}: ${v.join(", ")}`),
      roles,
    });
  }
  return out;
}

/** Gunpla grade by filled slots: 1 HG, 2 RG, 3 MG, 4+ PG. */
export function gradeIndex(view: StackView, runners: KitRunner[]): 0 | 1 | 2 | 3 {
  const n = Math.max(1, Math.min(4, view.stats.filled_slots || runners.length));
  return (n - 1) as 0 | 1 | 2 | 3;
}

export const GRADES = [
  { code: "HG", name: "High Grade", scale: "1/144" },
  { code: "RG", name: "Real Grade", scale: "1/144" },
  { code: "MG", name: "Master Grade", scale: "1/100" },
  { code: "PG", name: "Perfect Grade", scale: "1/60" },
] as const;

/** "2026-11-20" -> "2026.11.20". */
export function verDate(asOf: string): string {
  return asOf.slice(0, 10).replace(/-/g, ".");
}

export function truncate(s: string, max: number): string {
  if (max < 2) return "…";
  return s.length <= max ? s : `${s.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

/** Word-wrap into at most `lines` lines of `max` chars; the last line is truncated with an ellipsis. */
export function wrapLines(s: string, max: number, lines: number): string[] {
  const words = s.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  let i = 0;
  for (; i < words.length; i++) {
    const w = words[i]!;
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= max) {
      cur = next;
      continue;
    }
    if (out.length === lines - 1) break;
    if (cur) out.push(cur);
    cur = w.length > max ? truncate(w, max) : w;
    if (w.length > max && out.length === lines - 1) {
      i++;
      break;
    }
  }
  const rest = i < words.length;
  if (cur) out.push(rest ? truncate(`${cur} ${words.slice(i).join(" ")}`, max) : cur);
  return out.slice(0, lines);
}

/** Approximate glyph width ratio for sans text, used to size truncation. */
export const CHAR_W = 0.56;

export function charsFor(width: number, fontSize: number, ratio = CHAR_W): number {
  return Math.max(3, Math.floor(width / (fontSize * ratio)));
}

/** Words longer than this are truncated even after shrinking. */
export const LONG_WORD = 14;

/**
 * Font size for a part name in a box `width` wide: shrink (down to `minRatio` of `fs`) until the longest word
 * fits on one line, so "Superwhisper" or "NotebookLM" show in full instead of "SUPERWHIS…".
 */
export function nameFontSize(name: string, width: number, fs: number, ratio: number, minRatio = 0.6): number {
  const longest = Math.min(LONG_WORD, Math.max(0, ...name.split(/\s+/).map((w) => w.length)));
  if (longest <= charsFor(width, fs, ratio)) return fs;
  const fit = Math.floor((width / (longest * ratio)) * 10) / 10;
  return Math.max(Math.round(fs * minRatio * 10) / 10, Math.min(fs, fit));
}

// ---- Fitting parts onto a runner -------------------------------------------------------------

export const MAX_PARTS = 8;
export const BASE_SLOT_W = 120; // part slot width at role scale 1 and s = 1
export const BAG_W = 86;

export function slotWidth(role: RoleId, s: number): number {
  return Math.round(BASE_SLOT_W * (0.5 + ROLE_SCALE[role] * 0.5) * s);
}

export interface Fitted {
  shown: KitPart[];
  overflow: number;
}

/** Keep as many parts as fit in `width` (max 8), reserving room for a "+N" bag when some are left over. */
export function fitParts(parts: KitPart[], width: number, s: number, cap = MAX_PARTS): Fitted {
  const shown: KitPart[] = [];
  let used = 0;
  for (let i = 0; i < parts.length; i++) {
    const w = slotWidth(parts[i]!.role, s);
    const remaining = parts.length - i - 1;
    if (shown.length >= cap || used + w + (remaining > 0 ? BAG_W * s : 0) > width) break;
    shown.push(parts[i]!);
    used += w;
  }
  if (!shown.length && parts.length) shown.push(parts[0]!);
  return { shown, overflow: parts.length - shown.length };
}

export function partsWidth(f: Fitted, s: number): number {
  return f.shown.reduce((a, p) => a + slotWidth(p.role, s), 0) + (f.overflow ? BAG_W * s : 0);
}

/** Split a horizontal runner of `width` between sections (banner): every section gets ≥1 part, the rest round-robin. */
export function allocate(runners: KitRunner[], width: number, s: number, overhead: number, cap = MAX_PARTS): Fitted[] {
  const counts = runners.map(() => 1);
  const total = () =>
    runners.reduce((a, r, i) => {
      const f = { shown: r.parts.slice(0, counts[i]), overflow: r.parts.length - counts[i]! };
      return a + overhead + partsWidth(f, s);
    }, 0);
  let grew = true;
  while (grew) {
    grew = false;
    const order = runners
      .map((r, i) => ({ i, ratio: counts[i]! / r.parts.length }))
      .filter(({ i }) => counts[i]! < Math.min(cap, runners[i]!.parts.length))
      .sort((a, b) => a.ratio - b.ratio);
    for (const { i } of order) {
      counts[i]!++;
      if (total() <= width) {
        grew = true;
        break;
      }
      counts[i]!--;
    }
  }
  return runners.map((r, i) => ({ shown: r.parts.slice(0, counts[i]), overflow: r.parts.length - counts[i]! }));
}

export function shapeFor(p: KitPart): "octagon" | "plate" | "shield" | "block" | "disc" | "card" | "tile" {
  const k = p.tool?.kind ?? p.facet;
  if (p.facet === "model" || k === "model") return "octagon";
  if (p.facet === "agent" || k === "personal_agent") return "shield";
  if (p.facet === "harness" || k === "harness") return "plate";
  if (p.facet === "device" || k === "device") return "block";
  if (k === "dictation") return "disc";
  if (k === "memory_tool") return "card";
  return "tile";
}

export function countKind(view: StackView, facet: string): number {
  const seen = new Set<string>();
  for (const s of view.slots) for (const r of s.rigs) for (const p of r.parts) if (p.facet === facet && p.tool) seen.add(p.tool.id);
  return seen.size;
}

export type { Format };
