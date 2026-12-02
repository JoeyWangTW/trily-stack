// Pure derivations for the "AI Facts" label. No JSX, no data deps: StackView in, plain values out.
import type { PartView, RigView, RoleId, SlotView, StackView } from "@/core/types";
import { isMethodItem, itemCount } from "../shared";

/** Facet display names. StackView carries facet keys only (see PR "Contract gaps"). */
const FACET_LABEL: Record<string, string> = {
  model: "Model",
  harness: "Harness",
  client: "Client",
  agent: "Agent",
  runs_on: "Runs on",
  device: "Device",
  tool: "Tool",
  mode: "Mode",
  input_device: "Input device",
  methods: "Methods",
  tools: "Tools",
  shared_across_agents: "Shared",
};

export function facetLabel(key: string): string {
  if (FACET_LABEL[key]) return FACET_LABEL[key];
  const s = key.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const ROLE_TASTE: Record<RoleId, string> = { primary: "Primary", secondary: "Secondary", specific_tasks: "Specific tasks" };
export const ROLE_MEME: Record<RoleId, string> = { primary: "Main character", secondary: "Side quest", specific_tasks: "Break glass" };

/** Hard character clip with an ellipsis, so long names never blow up a layout (Satori has no reliable ellipsis). */
export function clip(s: string, max: number): string {
  const t = s.trim();
  return t.length <= max ? t : `${t.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-11-20" -> "Nov 20, 2026" without Date/timezone surprises. */
export function prettyDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(iso);
  if (!m) return iso;
  const mon = MONTHS[Number(m[2]) - 1] ?? m[2];
  return m[3] ? `${mon} ${Number(m[3])}, ${m[1]}` : `${mon} ${m[1]}`;
}

export function money(usd: number): string {
  return `$${Math.round(usd).toLocaleString("en-US")}`;
}

export interface FacetLine {
  facet: string;
  label: string;
  parts: PartView[];
}

export interface RigBlock {
  role: RoleId;
  weight?: number;
  cost?: number;
  facets: FacetLine[];
  /** Parts hidden by the per-section budget. */
  hidden: number;
}

export interface SlotBlock {
  key: string;
  label: string;
  rigs: RigBlock[];
  hidden: number;
}

function groupFacets(rig: RigView): FacetLine[] {
  const out: FacetLine[] = [];
  for (const p of rig.parts) {
    const last = out.find((f) => f.facet === p.facet);
    if (last) last.parts.push(p);
    else out.push({ facet: p.facet, label: facetLabel(p.facet), parts: [p] });
  }
  return out;
}

/** Slots with facets grouped, keeping at most `maxParts` values per rig section (the rest becomes "+N"). */
export function slotBlocks(view: StackView, maxParts = 8): SlotBlock[] {
  return view.slots
    .filter((s) => s.rigs.some((r) => r.parts.length > 0))
    .map((s) => {
      let hiddenSlot = 0;
      const rigs = s.rigs
        .filter((r) => r.parts.length > 0)
        .map((r) => {
          let budget = maxParts;
          let hidden = 0;
          const facets: FacetLine[] = [];
          for (const f of groupFacets(r)) {
            const keep = f.parts.slice(0, Math.max(0, budget));
            hidden += f.parts.length - keep.length;
            budget -= keep.length;
            if (keep.length) facets.push({ ...f, parts: keep });
          }
          hiddenSlot += hidden;
          return { role: r.role, weight: r.weight_pct ?? undefined, cost: r.cost_monthly_usd ?? undefined, facets, hidden };
        });
      return { key: s.key, label: s.label, rigs, hidden: hiddenSlot };
    });
}

const ROLE_WEIGHT: Record<RoleId, number> = { primary: 50, secondary: 30, specific_tasks: 15 };

export interface WeightedTool {
  part: PartView;
  slot: string;
  score: number;
}

/**
 * Every ingredient (tool part, or a method/free-text item like "Instruction files"), deduped by label,
 * ordered "by weight" (rig weight_pct, else role default), ties by slot order.
 */
export function toolsByWeight(view: StackView): WeightedTool[] {
  const best = new Map<string, WeightedTool & { order: number }>();
  let order = 0;
  for (const s of view.slots)
    for (const r of s.rigs) {
      const score = r.weight_pct ?? ROLE_WEIGHT[r.role];
      for (const p of r.parts) {
        if (!p.tool && !isMethodItem(p)) continue;
        const prev = best.get(p.label);
        if (!prev || prev.score < score) best.set(p.label, { part: p, slot: s.key, score, order: prev?.order ?? order });
        order++;
      }
    }
  return [...best.values()].sort((a, b) => b.score - a.score || a.order - b.order);
}

/** The headline items of a slot: tool parts of its first rig, then the rest; a slot without tools lists its methods. */
export function slotTools(slot: SlotView | SlotBlock): PartView[] {
  const seen = new Set<string>();
  const out: PartView[] = [];
  const rigs = "order" in slot ? slot.rigs.map((r) => r.parts) : slot.rigs.map((r) => r.facets.flatMap((f) => f.parts));
  for (const parts of rigs)
    for (const p of parts)
      if (p.tool && !seen.has(p.label)) {
        seen.add(p.label);
        out.push(p);
      }
  if (out.length) return out;
  for (const parts of rigs)
    for (const p of parts)
      if (isMethodItem(p) && !seen.has(p.label)) {
        seen.add(p.label);
        out.push(p);
      }
  return out;
}

/** Non-tool parts (enums, free text) for a slot, e.g. "CLI", "Local machine". */
export function slotTraits(slot: SlotView): string[] {
  const out: string[] = [];
  for (const r of slot.rigs) for (const p of r.parts) if (!p.tool && !out.includes(p.label)) out.push(p.label);
  return out;
}

/** Weight of the slot's lead rig, if any rig carries one. */
export function slotWeight(slot: SlotView): number | undefined {
  return slot.rigs.find((r) => r.weight_pct != null)?.weight_pct ?? undefined;
}

export function slotCost(slot: SlotView): number | undefined {
  const costs = slot.rigs.map((r) => r.cost_monthly_usd).filter((c): c is number => c != null);
  return costs.length ? costs.reduce((a, b) => a + b, 0) : undefined;
}

export function totalCost(view: StackView): number | undefined {
  return view.stats.cost_monthly_usd ?? undefined;
}

export function ingredients(view: StackView): string {
  return ingredientParts(view)
    .map((p) => p.label)
    .join(", ");
}

/** Ingredients as parts (for the logo list), heaviest first. */
export function ingredientParts(view: StackView): PartView[] {
  return toolsByWeight(view).map((t) => t.part);
}

/** "1 item" / "3 tools". stats.tool_count leaves out methods, so count them too. */
export function itemNoun(n: number, allTools: boolean): string {
  return allTools ? (n === 1 ? "tool" : "tools") : n === 1 ? "item" : "items";
}

export function items(view: StackView): { n: number; noun: string } {
  const n = itemCount(view);
  return { n, noun: itemNoun(n, n === view.stats.tool_count) };
}

export function isCompiled(view: StackView): boolean {
  return view.owner.kind === "person" && view.owner.unofficial;
}

export function footnote(view: StackView): string {
  return isCompiled(view) ? `Compiled from public posts. Not endorsed by ${view.owner.display_name}.` : "Self-reported.";
}

// ---------- Meme helpers ----------

/** Tools that reliably start a reply-guy debate. Matched by tool id; declining tools always qualify. */
const DEBATE_BAIT = new Set([
  "claude-code",
  "codex",
  "cursor",
  "windsurf",
  "github-copilot",
  "grok",
  "grok-bot",
  "deepseek",
  "obsidian",
  "notion",
  "openclaw",
  "mac-mini",
  "vim",
]);

/** Debate-bait tools first; falls back to the heaviest tools so "Contains:" is never empty. */
export function containsTools(view: StackView, max = 5): { shown: PartView[]; hidden: number; traces: PartView[] } {
  const all = toolsByWeight(view).map((t) => t.part);
  const bait = all.filter((p) => p.tool && (DEBATE_BAIT.has(p.tool.id) || p.tool.trend === "declining"));
  const picked = bait.length ? bait : all.slice(0, 3);
  const rest = all.filter((p) => !picked.includes(p));
  return { shown: picked.slice(0, max), hidden: Math.max(0, picked.length - max), traces: rest };
}

function has(view: StackView, ...ids: string[]): boolean {
  return view.slots.some((s) => s.rigs.some((r) => r.parts.some((p) => p.tool && ids.includes(p.tool.id))));
}
function hasLabel(view: StackView, label: string): boolean {
  return view.slots.some((s) => s.rigs.some((r) => r.parts.some((p) => p.label === label)));
}

/**
 * Fine-print warnings. Jokes target tools, workflows and the industry, never the person.
 * Specific ones first, then fillers picked deterministically from the view's rev.
 */
export function warnings(view: StackView, max = 4): string[] {
  const out: string[] = [];
  const declining = toolsByWeight(view).find((t) => t.part.tool?.trend === "declining");
  if (has(view, "claude-code") && has(view, "codex")) out.push("Contains both Claude Code and Codex. Do not mention either in the group chat.");
  if (declining) out.push(`Contains ${clip(declining.part.label, 24)}. Ask your doctor whether ${clip(declining.part.label, 24)} is still right for you.`);
  if (has(view, "mac-mini", "mac-studio")) out.push("Mac mini is load-bearing. Do not unplug to charge phone.");
  if (has(view, "vps") || hasLabel(view, "Own VPS")) out.push("Personal agent lives on a VPS. Pays no rent. Has root.");
  if (has(view, "obsidian") && has(view, "notion")) out.push("Uses both Obsidian and Notion. Notes about notes may occur.");
  const memMethods = view.slots.find((s) => s.key === "memory")?.rigs.flatMap((r) => r.parts.filter((p) => p.facet === "methods")).length ?? 0;
  if (memMethods >= 4) out.push("Memory system has its own memory system.");
  if (view.slots.some((s) => s.key === "dictation")) out.push("May be heard talking to a laptop in public. This is normal now.");
  const cost = view.stats.cost_monthly_usd;
  if (cost != null && cost >= 200) out.push(`Burn rate ${money(cost)}/mo. Keep label away from accountants.`);
  const { n, noun } = items(view);
  if (n >= 15) out.push(`${n} ${noun}. Some of them are probably talking to each other right now.`);
  if (n <= 2) out.push("Single-origin stack. Small batch. Artisanal.");

  const fillers = [
    "Do not operate heavy machinery while the agent is thinking.",
    "Side effects may include shipping on a Saturday.",
    "If symptoms persist for more than 4 hours, /clear.",
    "Keep out of reach of product managers.",
    "Results not typical. Context window sold separately.",
    "Store in a cool, dry place with a stable Wi-Fi connection.",
    "Benchmarks are for display purposes only.",
  ];
  let seed = 0;
  for (const ch of view.rev) seed = (seed * 33 + ch.charCodeAt(0)) >>> 0;
  for (let i = 0; out.length < max && i < fillers.length; i++) {
    const f = fillers[(seed + i) % fillers.length]!;
    if (!out.includes(f)) out.push(f);
  }
  return out.slice(0, max);
}

/** Sticker text for the meme label. */
export function stickerText(view: StackView): [string, string] {
  const { n, noun } = items(view);
  if (n >= 10) return ["NOW WITH", `${n} ${noun.toUpperCase()}`];
  if (n <= 2) return ["SMALL", "BATCH"];
  return ["100%", "VIBE-CODED"];
}

/** Pick as many labels as fit in `budget` characters (each clipped to `maxEach`); the rest is reported as hidden. */
export function fitLabels<T extends { label: string }>(items: T[], budget: number, maxEach: number): { shown: (T & { text: string })[]; hidden: number } {
  const shown: (T & { text: string })[] = [];
  let used = 0;
  for (const it of items) {
    const text = clip(it.label, maxEach);
    if (shown.length > 0 && used + text.length + 4 > budget) break;
    shown.push({ ...it, text });
    used += text.length + 4;
  }
  return { shown, hidden: items.length - shown.length };
}
