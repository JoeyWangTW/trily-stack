// StackDoc -> StackView expansion and snapshot diffing.
import { contentHash } from "./hash";
import { getDefaultSlotRegistry, type SlotRegistry, type ToolIndex } from "./registry";
import type { Person, Snapshot, StackDoc, ToolRef, FacetDef } from "./schema";
import { isStale } from "./validate";
import type { PartView, RigView, SlotView, StackView, ToolView } from "./types";

export interface ViewContext {
  /** Defaults to the bundled data/seed/slots.json registry. */
  slots?: SlotRegistry;
  /** Needed to resolve person owners; falls back to the stack title. */
  people?: ReadonlyMap<string, Person>;
}

const ROLE_ORDER: RigView["role"][] = ["primary", "secondary", "specific_tasks"];

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "x";
}

export function toolView(ref: ToolRef, tools: ToolIndex, facet: FacetDef): ToolView {
  const t = ref.tool ? tools.get(ref.tool) : undefined;
  if (t) return { id: t.id, name: t.name, logo_url: t.logo_url, kind: t.kinds[0]!, trend: t.trend };
  const name = ref.custom_name ?? ref.tool ?? "Unknown";
  return {
    id: `custom:${slugify(name)}`,
    name,
    logo_url: null,
    kind: facet.tool_kinds?.[0] ?? facet.key,
    trend: null,
  };
}

export function partLabel(ref: ToolRef, tool: ToolView): string {
  return ref.version ? `${tool.name} ${ref.version}` : tool.name;
}

export function pickSnapshot(doc: StackDoc, snapshotId: string | "current"): Snapshot {
  const snap =
    snapshotId === "current"
      ? doc.snapshots.find((s) => s.is_current)
      : doc.snapshots.find((s) => s.id === snapshotId);
  if (!snap) throw new Error(`snapshot ${snapshotId} not found in ${doc.stack.id}`);
  return snap;
}

/** Snapshots sorted oldest -> newest. */
export function orderedSnapshots(doc: StackDoc): Snapshot[] {
  return [...doc.snapshots].sort((a, b) => a.as_of.localeCompare(b.as_of) || a.id.localeCompare(b.id));
}

function expandSlots(snap: Snapshot, tools: ToolIndex, registry: SlotRegistry): SlotView[] {
  const out: SlotView[] = [];
  for (const def of registry.slots) {
    const entry = snap.entries.find((e) => e.slot === def.key);
    if (!entry) continue;
    const stale = isStale(entry, snap.as_of);
    const rigs: RigView[] = [];
    const sortedRigs = [...entry.rigs].sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
    for (const rig of sortedRigs) {
      const parts: PartView[] = [];
      for (const f of def.facets) {
        const v = rig.facets[f.key];
        if (v === undefined) continue;
        if (Array.isArray(v)) {
          for (const ref of v) {
            const tool = toolView(ref, tools, f);
            parts.push({ facet: f.key, label: partLabel(ref, tool), tool });
          }
        } else if ("enum" in v) {
          parts.push({ facet: f.key, label: f.options?.find((o) => o.value === v.enum)?.label ?? v.enum });
        } else if ("enums" in v) {
          for (const e of v.enums) parts.push({ facet: f.key, label: f.options?.find((o) => o.value === e)?.label ?? e });
        } else if (v.text.trim()) {
          parts.push({ facet: f.key, label: v.text.trim() });
        }
      }
      if (parts.length === 0) continue;
      if (stale) for (const p of parts) p.stale = true;
      const rv: RigView = { role: rig.role, parts };
      if (rig.weight_pct != null) rv.weight_pct = rig.weight_pct;
      if (rig.cost_monthly_usd != null) rv.cost_monthly_usd = rig.cost_monthly_usd;
      rigs.push(rv);
    }
    if (rigs.length > 0) out.push({ key: def.key, label: def.label, order: def.order, rigs });
  }
  return out;
}

interface ToolOccurrence {
  label: string; // tool name + version: version bumps count as replacements
  toolId: string;
  /** slot/facet/kind/role: only tools in the same group can replace each other. */
  group: string;
}

function occurrences(snap: Snapshot, tools: ToolIndex, registry: SlotRegistry): ToolOccurrence[] {
  const out: ToolOccurrence[] = [];
  for (const def of registry.slots) {
    const entry = snap.entries.find((e) => e.slot === def.key);
    if (!entry) continue;
    for (const rig of entry.rigs) {
      for (const f of def.facets) {
        const v = rig.facets[f.key];
        if (!Array.isArray(v)) continue;
        for (const ref of v) {
          const tool = toolView(ref, tools, f);
          const kinds: string[] = (ref.tool && tools.get(ref.tool)?.kinds) || [tool.kind];
          const facetKinds: readonly string[] = f.tool_kinds ?? [];
          const kind = kinds.find((k) => facetKinds.includes(k)) ?? kinds[0];
          out.push({ label: partLabel(ref, tool), toolId: tool.id, group: `${def.key}/${f.key}/${kind}/${rig.role}` });
        }
      }
    }
  }
  return out;
}

function uniqueLabels(occ: ToolOccurrence[]): string[] {
  return [...new Set(occ.map((o) => o.label))];
}

/**
 * Tool-level diff between two snapshots. Identity is the part label (name + version), and a
 * tool counts as added/removed only if its label is new/gone anywhere in the stack. A removed
 * and an added tool pair up as `replaced` only within the same slot, facet, tool kind and rig
 * role, and only when unambiguous: first the same tool with a new version ("Claude Opus 4.6" ->
 * "Claude Opus 5.5"), then a group with exactly one removed and one added tool. Everything else
 * is reported as plain added/removed.
 */
export function diffSnapshots(
  prev: Snapshot,
  curr: Snapshot,
  tools: ToolIndex,
  registry: SlotRegistry = getDefaultSlotRegistry(),
): NonNullable<StackView["changes_since_previous"]> {
  const p = occurrences(prev, tools, registry);
  const c = occurrences(curr, tools, registry);
  const pLabels = new Set(p.map((o) => o.label));
  const cLabels = new Set(c.map((o) => o.label));
  const removed = uniqueLabels(p).filter((l) => !cLabels.has(l));
  const added = uniqueLabels(c).filter((l) => !pLabels.has(l));
  const pairs = new Map<string, string>(); // removed label -> added label
  const usedAdded = new Set<string>();
  const pair = (from: string, to: string) => {
    pairs.set(from, to);
    usedAdded.add(to);
  };
  const occOf = (occ: ToolOccurrence[], label: string) => occ.filter((o) => o.label === label);

  // 1. Same tool, new version, same group.
  for (const r of removed) {
    const ro = occOf(p, r);
    const match = added.find(
      (a) => !usedAdded.has(a) && occOf(c, a).some((ao) => ro.some((x) => x.group === ao.group && x.toolId === ao.toolId)),
    );
    if (match) pair(r, match);
  }
  // 2. Exactly one unpaired removed and one unpaired added tool in a group.
  for (const group of new Set(p.map((o) => o.group))) {
    const rs = removed.filter((r) => !pairs.has(r) && occOf(p, r).some((o) => o.group === group));
    const as = added.filter((a) => !usedAdded.has(a) && occOf(c, a).some((o) => o.group === group));
    if (rs.length === 1 && as.length === 1) pair(rs[0]!, as[0]!);
  }

  return {
    from: prev.as_of,
    added: added.filter((a) => !usedAdded.has(a)),
    removed: removed.filter((r) => !pairs.has(r)),
    replaced: removed.filter((r) => pairs.has(r)).map((r) => ({ from: r, to: pairs.get(r)! })),
  };
}

export function toView(
  doc: StackDoc,
  snapshotId: string | "current",
  toolIndex: ToolIndex,
  ctx: ViewContext = {},
): StackView {
  const registry = ctx.slots ?? getDefaultSlotRegistry();
  const snap = pickSnapshot(doc, snapshotId);
  const slots = expandSlots(snap, toolIndex, registry);

  const { stack } = doc;
  let owner: StackView["owner"];
  if (stack.owner.type === "person") {
    const person = ctx.people?.get(stack.owner.person_id);
    owner = { kind: "person", display_name: person?.display_name ?? stack.title, unofficial: stack.unofficial };
    const handle = person?.x_handle ?? person?.handle;
    if (handle) owner.handle = handle;
    if (person?.avatar_url) owner.avatar_url = person.avatar_url;
  } else {
    owner = { kind: "anon", display_name: stack.owner.display_name?.trim() || "Anonymous", unofficial: stack.unofficial };
    if (stack.owner.handle) owner.handle = stack.owner.handle;
  }

  const toolIds = new Set<string>();
  let cost = 0;
  let hasCost = false;
  for (const s of slots)
    for (const r of s.rigs) {
      if (r.cost_monthly_usd != null) {
        cost += r.cost_monthly_usd;
        hasCost = true;
      }
      for (const part of r.parts) if (part.tool) toolIds.add(part.tool.id);
    }
  const stats: StackView["stats"] = { filled_slots: slots.length, tool_count: toolIds.size };
  if (hasCost) stats.cost_monthly_usd = Math.round(cost * 100) / 100;

  const view: Omit<StackView, "rev"> & { rev?: string } = {
    slug: stack.slug,
    title: stack.title,
    owner,
    as_of: snap.as_of,
    slots,
    stats,
  };

  const ordered = orderedSnapshots(doc);
  const idx = ordered.indexOf(snap);
  const prev = idx > 0 ? ordered[idx - 1] : undefined;
  if (prev) view.changes_since_previous = diffSnapshots(prev, snap, toolIndex, registry);

  return { ...view, rev: contentHash(view) };
}
