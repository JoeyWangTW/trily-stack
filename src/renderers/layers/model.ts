// Layer model shared by the taste and meme designs. Pure functions, no React.
import type { PartView, RigView, SlotView, StackView, ToolView } from "@/core/types";
import { isStalePart } from "../shared";

/** Physical stacking: foundations at the bottom, the interface you talk to on top. */
const STACK_RANK: Record<string, number> = { memory: 0, personal_agent: 1, coding_agent: 2, dictation: 3 };
const TIER: Record<string, string> = { memory: "Foundation", personal_agent: "Foundation", coding_agent: "Work", dictation: "Interface" };

export const MAX_PARTS = 8;

export interface Chip {
  label: string;
  facet: string;
  tool?: ToolView;
  /** Carried forward and not confirmed for a long time: drawn faded with a "may be out of date" marker. */
  stale?: boolean;
}

export interface LayerRig {
  role: RigView["role"];
  weight?: number;
  chips: Chip[];
}

export interface Layer {
  key: string;
  label: string;
  tier: string;
  /** 1 = bottom of the stack. */
  level: number;
  rigs: LayerRig[];
  /** Tool parts across rigs, deduped by label. */
  chips: Chip[];
  /** Non-tool parts (enums, free text), deduped and lightly phrased. */
  meta: string[];
}

function metaLabel(slot: SlotView, p: PartView): string | null {
  if (p.label.toLowerCase() === slot.label.toLowerCase()) return null;
  if (p.facet === "shared_across_agents") return `Shared: ${p.label}`;
  return p.label;
}

function rank(slot: SlotView): number {
  return STACK_RANK[slot.key] ?? 1.5 + slot.order / 100;
}

/** Layers ordered top (interface) to bottom (foundation). Empty slots are dropped. */
export function buildLayers(view: StackView): Layer[] {
  const slots = view.slots.filter((s) => s.rigs.some((r) => r.parts.length > 0));
  const bottomUp = [...slots].sort((a, b) => rank(a) - rank(b));
  const layers = bottomUp.map((slot, i): Layer => {
    const seen = new Set<string>();
    const metaSeen = new Set<string>();
    const chips: Chip[] = [];
    const meta: string[] = [];
    const rigs = slot.rigs.map((r): LayerRig => {
      const rigChips: Chip[] = [];
      for (const p of r.parts) {
        if (p.tool) {
          if (seen.has(p.label)) continue;
          seen.add(p.label);
          const c: Chip = { label: p.label, facet: p.facet, tool: p.tool, ...(isStalePart(p) ? { stale: true } : {}) };
          rigChips.push(c);
          chips.push(c);
        } else {
          const m = metaLabel(slot, p);
          if (m && !metaSeen.has(m)) {
            metaSeen.add(m);
            meta.push(m);
          }
        }
      }
      return { role: r.role, weight: r.weight_pct, chips: rigChips };
    });
    return { key: slot.key, label: slot.label, tier: TIER[slot.key] ?? "Layer", level: i + 1, rigs, chips, meta };
  });
  // A layer with only enum parts (e.g. memory "Notes vault") still renders: meta is content.
  return layers.filter((l) => l.chips.length > 0 || l.meta.length > 0).reverse();
}

export interface Ghost {
  from: string;
  names: string[];
}

/** Tools that left the stack since the previous snapshot (removed + replaced-from). */
export function buildGhost(view: StackView): Ghost | null {
  const c = view.changes_since_previous;
  if (!c) return null;
  const names = [...c.removed, ...c.replaced.map((r) => r.from)];
  return names.length ? { from: c.from, names: [...new Set(names)] } : null;
}

/** Relative thickness of a layer: rig count, nudged by how many tools it carries. */
export function thickness(layer: Layer): number {
  return 1 + 0.45 * (layer.rigs.length - 1) + Math.min(0.3, layer.chips.length * 0.03);
}

export function truncate(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, Math.max(1, max - 1));
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s.,·-]+$/, "")}…`;
}

/** Average glyph width as a fraction of font size (conservative for sans fonts). */
const GLYPH = 0.56;

/** Largest font size in [min, max] that fits `text` in `lines` lines of `width`; truncates at `min`. */
export function fitText(text: string, width: number, max: number, min: number, glyph = GLYPH, lines = 1): { size: number; text: string } {
  // Wrapping wastes part of each line, so budget ~85% of the extra lines.
  const room = width * (1 + (lines - 1) * 0.85);
  const size = Math.max(min, Math.min(max, Math.floor(room / Math.max(1, text.length * glyph))));
  const maxChars = Math.floor(room / (size * glyph));
  return { size, text: truncate(text, maxChars) };
}

export interface ChipFit {
  shown: Chip[];
  hidden: number;
}

/** Chips that fit on one row of `width` px (badge + label), capped at MAX_PARTS; the rest collapse to "+N". */
export function fitRow(chips: Chip[], width: number, o: { font: number; badge: number; gap: number; maxChars: number; pad?: number; glyph?: number }): ChipFit {
  const w = (c: Chip) => o.badge + (o.pad ?? 0) + 8 + truncate(c.label, o.maxChars).length * o.font * (o.glyph ?? GLYPH) + o.gap;
  const more = o.font * 2.6 + o.gap;
  const shown: Chip[] = [];
  let used = 0;
  for (let i = 0; i < chips.length && shown.length < MAX_PARTS; i++) {
    const last = i === chips.length - 1;
    const next = used + w(chips[i]!);
    if (next + (last ? 0 : more) > width && !(last && next <= width)) break;
    shown.push(chips[i]!);
    used = next;
  }
  return { shown, hidden: chips.length - shown.length };
}

/** First `n` chips (n ≤ MAX_PARTS); the rest collapse to "+N". */
export function capCount(chips: Chip[], n: number): ChipFit {
  const k = Math.max(0, Math.min(n, MAX_PARTS, chips.length));
  return { shown: chips.slice(0, k), hidden: chips.length - k };
}

/** Split MAX_PARTS across rigs so every rig shows something; unused budget flows to later rigs. */
export function allotRigs(rigs: LayerRig[], budget = MAX_PARTS): ChipFit[] {
  const out: ChipFit[] = [];
  let left = budget;
  rigs.forEach((r, i) => {
    const remainingRigs = rigs.length - i;
    const fair = Math.max(1, Math.floor(left / remainingRigs));
    const n = Math.min(r.chips.length, fair);
    out.push({ shown: r.chips.slice(0, n), hidden: r.chips.length - n });
    left -= n;
  });
  return out;
}

/** The tool that best represents a layer in prose: the harness/agent/app before the model. */
export function headline(layer: Layer): string | null {
  const pref = layer.chips.find((c) => c.facet !== "model" && c.facet !== "device") ?? layer.chips[0];
  return pref?.label ?? layer.meta[0] ?? null;
}

export function possessive(name: string): string {
  return name.endsWith("s") ? `${name}'` : `${name}'s`;
}
