// Server-side helpers that turn data-layer StackDocs into serializable page props.
import { isStale, orderedSnapshots, type StackDoc } from "@/core";
import { getPeople, getPersonStackDoc, getSlotDefs, getTools, viewOf } from "@/data";
import type { EntryInfo, PersonSummary, SnapshotInfo, ToolChip } from "./types";

/** Snapshots newest first, each with its view (incl. diff vs previous) and evidence. */
export function snapshotInfos(doc: StackDoc): SnapshotInfo[] {
  const slotDefs = getSlotDefs();
  const order = new Map(slotDefs.map((s) => [s.key, s.order]));
  return orderedSnapshots(doc)
    .reverse()
    .map((snap) => {
      const view = viewOf(doc, snap.id);
      const toolsOf = (slot: string) => [
        ...new Set((view.slots.find((s) => s.key === slot)?.rigs ?? []).flatMap((r) => r.parts.filter((p) => p.tool).map((p) => p.label))),
      ];
      return {
        id: snap.id,
        as_of: snap.as_of,
        is_current: snap.is_current,
        view,
        entries: [...snap.entries]
          .sort((a, b) => (order.get(a.slot) ?? 99) - (order.get(b.slot) ?? 99))
          .map((e): EntryInfo => ({
            slot: e.slot,
            slotLabel: slotDefs.find((s) => s.key === e.slot)?.label ?? e.slot,
            confidence: e.confidence,
            note: e.note,
            carriedForward: Boolean(e.carried_forward),
            lastConfirmed: e.last_confirmed,
            stale: isStale(e, snap.as_of),
            tools: toolsOf(e.slot),
            evidence: [...(e.evidence ?? [])]
              .sort((a, b) => b.posted_on.localeCompare(a.posted_on))
              .map((ev) => ({ url: ev.url, post_id: ev.post_id, posted_on: ev.posted_on, stance: ev.stance, note: ev.note })),
          })),
      };
    });
}

export function personSummaries(): PersonSummary[] {
  return getPeople()
    .flatMap((p) => {
      const doc = getPersonStackDoc(p.slug);
      if (!doc || !doc.stack.listed) return [];
      const view = viewOf(doc);
      const tools: ToolChip[] = [];
      for (const s of view.slots)
        for (const r of s.rigs)
          for (const part of r.parts) {
            if (!part.tool) continue;
            const seen = tools.find((t) => t.label === part.label);
            if (!seen) tools.push({ label: part.label, stale: Boolean(part.stale) });
            else if (!part.stale) seen.stale = false;
          }
      return [{
        slug: p.slug,
        display_name: p.display_name,
        handle: p.handle,
        x_handle: p.x_handle ?? p.handle,
        avatar_url: view.owner.avatar_url,
        bio_note: p.bio_note,
        as_of: view.as_of,
        snapshot_count: doc.snapshots.length,
        tools,
        slot_labels: view.slots.map((s) => s.label),
      }];
    })
    .sort((a, b) => b.as_of.localeCompare(a.as_of));
}

/** Rising tools from tools.json, ranked by how many curated current stacks use them. */
export function popularTools(limit = 14): { id: string; name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of getPeople()) {
    const doc = getPersonStackDoc(p.slug);
    if (!doc) continue;
    const ids = new Set<string>();
    for (const s of viewOf(doc).slots) for (const r of s.rigs) for (const part of r.parts) if (part.tool) ids.add(part.tool.id);
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return getTools()
    .filter((t) => t.trend === "rising")
    .map((t) => ({ id: t.id, name: t.name, count: counts.get(t.id) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}
