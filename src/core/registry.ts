// Slot registry + tool index loaders. data/seed/slots.json drives both the builder form and rendering.
import slotsJson from "@seed/slots.json";
import { SlotsFileSchema, ToolsFileSchema, type SlotDef, type Tool, type FacetDef } from "./schema";

export interface SlotRegistry {
  slots: SlotDef[]; // sorted by order
  byKey: ReadonlyMap<string, SlotDef>;
}

export type ToolIndex = ReadonlyMap<string, Tool>;

export function loadSlotRegistry(raw: unknown): SlotRegistry {
  const file = SlotsFileSchema.parse(raw);
  const slots = [...file.slots].sort((a, b) => a.order - b.order);
  const byKey = new Map(slots.map((s) => [s.key, s]));
  if (byKey.size !== slots.length) throw new Error("duplicate slot key in slot registry");
  return { slots, byKey };
}

export function buildToolIndex(raw: unknown): ToolIndex {
  const file = ToolsFileSchema.parse(raw);
  const index = new Map<string, Tool>();
  for (const t of file.tools) {
    if (index.has(t.id)) throw new Error(`duplicate tool id ${t.id}`);
    index.set(t.id, t);
  }
  return index;
}

export function facetDef(registry: SlotRegistry, slot: string, facet: string): FacetDef | undefined {
  return registry.byKey.get(slot)?.facets.find((f) => f.key === facet);
}

/** Tools allowed for a tool facet, in tools.json order. */
export function toolsForFacet(tools: ToolIndex, facet: FacetDef): Tool[] {
  const kinds = facet.tool_kinds ?? [];
  return [...tools.values()].filter((t) => t.kinds.some((k) => kinds.includes(k)));
}

let defaultRegistry: SlotRegistry | undefined;
/** The bundled registry from data/seed/slots.json. */
export function getDefaultSlotRegistry(): SlotRegistry {
  defaultRegistry ??= loadSlotRegistry(slotsJson);
  return defaultRegistry;
}
