// Pure builder logic (no React, no DOM): draft editing helpers, StackDoc normalization,
// validation, tool ordering and the celebrity-handle guard. Unit-tested in model.test.ts.
import {
  StackDocSchema,
  validateDoc,
  type FacetDef,
  type FacetValue,
  type Rig,
  type SlotDef,
  type SlotRegistry,
  type StackDoc,
  type Tool,
  type ToolIndex,
  type ToolRef,
  type Person,
} from "@/core";

export const NAME_MAX = 40;
export const NOTE_MAX = 140;
export const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/;

const TREND_RANK: Record<string, number> = { rising: 0, steady: 1, declining: 2 };

/**
 * Popular-first ordering for chips: rising > steady/unknown > declining, ties keep
 * tools.json order (which encodes the research prior until tools carry an explicit score).
 */
export function sortToolsByPrior(tools: Tool[]): Tool[] {
  return tools
    .map((t, i) => ({ t, i }))
    .sort((a, b) => (TREND_RANK[a.t.trend ?? "steady"]! - TREND_RANK[b.t.trend ?? "steady"]!) || a.i - b.i)
    .map((x) => x.t);
}

export function toolsFor(tools: Tool[], facet: FacetDef): Tool[] {
  const kinds = facet.tool_kinds ?? [];
  return sortToolsByPrior(tools.filter((t) => t.kinds.some((k) => kinds.includes(k))));
}

export function searchTools(tools: Tool[], q: string): Tool[] {
  const s = q.trim().toLowerCase();
  if (!s) return tools;
  return tools.filter((t) => t.name.toLowerCase().includes(s) || t.id.includes(s) || t.aliases?.some((a) => a.toLowerCase().includes(s)));
}

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "").replace(/\/.*$/, "");
}

/** Returns an error message, or null when the (optional) handle is acceptable. */
export function handleError(raw: string, people: Person[]): string | null {
  const h = normalizeHandle(raw);
  if (!h) return null;
  if (!HANDLE_RE.test(h)) return "Handles are 1–15 letters, numbers or underscores.";
  if (people.some((p) => p.handle && p.handle.toLowerCase() === h.toLowerCase()))
    return `@${h} has a curated profile here, so it can't be used on a self-made stack.`;
  return null;
}

// ---------- draft editing ----------

export function maxTools(f: FacetDef): number {
  return f.type === "tool_single" ? 1 : (f.max ?? Infinity);
}

export function isFacetVisible(f: FacetDef, rig: Rig): boolean {
  if (!f.show_when) return true;
  const gate = rig.facets[f.show_when.facet];
  return Boolean(gate && !Array.isArray(gate) && "enum" in gate && f.show_when.in.includes(gate.enum));
}

export function refsOf(rig: Rig, key: string): ToolRef[] {
  const v = rig.facets[key];
  return Array.isArray(v) ? v : [];
}

export function sameRef(a: ToolRef, b: ToolRef): boolean {
  return a.tool ? a.tool === b.tool : Boolean(a.custom_name) && a.custom_name?.toLowerCase() === b.custom_name?.toLowerCase();
}

/** Toggle a tool in a facet; single-tool facets replace, multi facets append up to max. */
export function toggleRef(rig: Rig, f: FacetDef, ref: ToolRef): Rig {
  const refs = refsOf(rig, f.key);
  let next: ToolRef[];
  if (refs.some((r) => sameRef(r, ref))) next = refs.filter((r) => !sameRef(r, ref));
  else if (maxTools(f) === 1) next = [ref];
  else if (refs.length >= maxTools(f)) return rig;
  else next = [...refs, ref];
  return setFacet(rig, f.key, next);
}

export function setFacet(rig: Rig, key: string, value: FacetValue | undefined): Rig {
  const facets = { ...rig.facets };
  if (value === undefined) delete facets[key];
  else facets[key] = value;
  return { ...rig, facets };
}

export function newRig(slot: SlotDef, existing: Rig[]): Rig {
  const used = new Set(existing.map((r) => r.role));
  const role = slot.roles.find((r) => !used.has(r)) ?? slot.roles[slot.roles.length - 1]!;
  return { role, facets: {} };
}

// ---------- normalization + validation ----------

function isEmptyValue(v: FacetValue): boolean {
  if (Array.isArray(v)) return v.length === 0;
  if ("enums" in v) return v.enums.length === 0;
  if ("text" in v) return !v.text.trim();
  return !v.enum;
}

function cleanRef(r: ToolRef): ToolRef {
  const out: ToolRef = r.tool ? { tool: r.tool } : { custom_name: r.custom_name!.trim().slice(0, 60) };
  const version = r.version?.trim();
  if (version) out.version = version.slice(0, 24);
  const detail = r.detail?.trim();
  if (detail) out.detail = detail.slice(0, 60);
  return out;
}

/** Drop empty facets/rigs/entries and hidden facets so the doc validates. */
export function normalizeDoc(doc: StackDoc, registry: SlotRegistry): StackDoc {
  const snapshots = doc.snapshots.map((snap) => {
    if (!snap.is_current) return snap;
    const entries = snap.entries.flatMap((entry) => {
      const def = registry.byKey.get(entry.slot);
      if (!def) return [];
      const rigs = entry.rigs.slice(0, def.max_rigs).flatMap((rig) => {
        const facets: Rig["facets"] = {};
        for (const f of def.facets) {
          const v = rig.facets[f.key];
          if (v === undefined || isEmptyValue(v) || !isFacetVisible(f, rig)) continue;
          if (Array.isArray(v)) facets[f.key] = v.filter((r) => r.tool || r.custom_name?.trim()).map(cleanRef);
          else if ("text" in v) facets[f.key] = { text: v.text.trim().slice(0, 80) };
          else facets[f.key] = v;
        }
        if (Object.keys(facets).length === 0) return [];
        const out: Rig = { role: rig.role, facets };
        if (rig.weight_pct != null && Number.isFinite(rig.weight_pct)) out.weight_pct = Math.min(100, Math.max(0, Math.round(rig.weight_pct)));
        if (rig.cost_monthly_usd != null && Number.isFinite(rig.cost_monthly_usd)) out.cost_monthly_usd = Math.max(0, rig.cost_monthly_usd);
        const note = rig.note?.trim();
        if (note) out.note = note.slice(0, NOTE_MAX);
        return [out];
      });
      return rigs.length ? [{ slot: entry.slot, rigs }] : [];
    });
    entries.sort((a, b) => (registry.byKey.get(a.slot)?.order ?? 0) - (registry.byKey.get(b.slot)?.order ?? 0));
    return { ...snap, entries };
  });
  const owner = doc.stack.owner;
  const stack = { ...doc.stack };
  if (owner.type === "anon") {
    const display_name = owner.display_name?.trim().slice(0, NAME_MAX) ?? "";
    const handle = normalizeHandle(owner.handle ?? "");
    stack.owner = { type: "anon", ...(display_name ? { display_name } : {}), ...(handle ? { handle } : {}) };
    stack.title = display_name ? `${display_name}'s AI stack` : "My AI stack";
  }
  return { ...doc, stack, snapshots };
}

export interface FormErrors {
  name?: string;
  handle?: string;
  slots: Record<string, string>;
  general?: string;
}

export function hasErrors(e: FormErrors): boolean {
  return Boolean(e.name || e.handle || e.general || Object.keys(e.slots).length);
}

/** Validate a normalized doc for saving. */
export function validateForSave(doc: StackDoc, registry: SlotRegistry, tools: ToolIndex, people: Person[]): FormErrors {
  const errors: FormErrors = { slots: {} };
  const owner = doc.stack.owner;
  if (owner.type === "anon") {
    if (!owner.display_name?.trim()) errors.name = "Add a display name.";
    else if (owner.display_name.length > NAME_MAX) errors.name = `Max ${NAME_MAX} characters.`;
    const he = handleError(owner.handle ?? "", people);
    if (he) errors.handle = he;
  }
  const snap = doc.snapshots.find((s) => s.is_current);
  if (!snap || snap.entries.length === 0) errors.general = "Fill at least one slot.";
  for (const issue of validateDoc(doc, registry, tools)) {
    const m = /entries\[(\d+)\]/.exec(issue.path);
    const slot = m && snap ? snap.entries[Number(m[1])]?.slot : undefined;
    const def = slot ? registry.byKey.get(slot) : undefined;
    const missing = /missing required facet (\w+)/.exec(issue.message);
    const label = missing ? def?.facets.find((f) => f.key === missing[1])?.label : undefined;
    const msg = label ? `Pick ${/^[aeiou]/i.test(label) ? "an" : "a"} ${label.toLowerCase()}, or skip this slot.` : issue.message;
    if (slot) errors.slots[slot] ??= msg;
    else errors.general ??= msg;
  }
  for (const entry of snap?.entries ?? []) {
    const need = NEEDS_ONE_OF[entry.slot];
    if (need && entry.rigs.some((r) => !need.facets.some((k) => r.facets[k] !== undefined))) errors.slots[entry.slot] ??= need.message;
  }
  const parsed = StackDocSchema.safeParse(doc);
  if (!parsed.success) errors.general ??= parsed.error.issues[0]?.message ?? "Invalid stack.";
  return errors;
}

/** Builder-only rule on top of validateDoc: each rig must carry the slot's main choice. */
const NEEDS_ONE_OF: Record<string, { facets: string[]; message: string }> = {
  coding_agent: { facets: ["model", "harness"], message: "Pick a model or a harness, or skip this slot." },
};

export type SlotStatus = "empty" | "ready" | "attention";

/**
 * Per-slot state for the counter, from the same rules Save uses: "ready" passes validation,
 * "attention" was started but would block Save, "empty" is untouched (dropped on save).
 */
export function slotStatuses(doc: StackDoc, registry: SlotRegistry, tools: ToolIndex, people: Person[]): Record<string, SlotStatus> {
  const normalized = normalizeDoc(doc, registry);
  const errors = validateForSave(normalized, registry, tools, people);
  const present = new Set(currentEntries(normalized).map((e) => e.slot));
  const out: Record<string, SlotStatus> = {};
  for (const def of registry.slots) out[def.key] = errors.slots[def.key] ? "attention" : present.has(def.key) ? "ready" : "empty";
  return out;
}

/** Fresh ids so a remixed copy never overwrites the original. */
export function remixCopy(doc: StackDoc, today: string): StackDoc {
  const id = `stk_anon_${Math.random().toString(36).slice(2, 10)}`;
  const current = doc.snapshots.find((s) => s.is_current) ?? doc.snapshots[0]!;
  return {
    ...doc,
    stack: { ...doc.stack, id, slug: id.replace(/_/g, "-"), owner_x_user_id: null, claimed_at: null, listed: false },
    snapshots: [{ ...current, id: "snp_1", as_of: today, is_current: true, source_kind: "user", entries: current.entries.map((e) => ({ slot: e.slot, rigs: e.rigs, ...(e.note ? { note: e.note } : {}) })) }],
  };
}

export function currentEntries(doc: StackDoc) {
  return doc.snapshots.find((s) => s.is_current)?.entries ?? [];
}

/** Replace the rigs of one slot in the current snapshot (empty list = skipped). */
export function setSlotRigs(doc: StackDoc, slot: string, rigs: Rig[]): StackDoc {
  return {
    ...doc,
    snapshots: doc.snapshots.map((s) => {
      if (!s.is_current) return s;
      const others = s.entries.filter((e) => e.slot !== slot);
      return { ...s, entries: rigs.length ? [...others, { slot, rigs }] : others };
    }),
  };
}

/** Text for the X intent: renderer copy minus its trailing link (the real share URL goes in `url`). */
export function intentText(copy: string): string {
  return copy.replace(/\s*https?:\/\/\S+\s*$/, "").trim();
}

export function xIntentUrl(text: string, url: string): string {
  return `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}
