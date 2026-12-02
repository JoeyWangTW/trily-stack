// Thin data-access layer. UI/renderers depend on these functions only, never on data/seed directly,
// so the backend can move to Supabase Postgres without touching them.
import { toView, type StackDoc, type StackView, type Person, type SlotDef, type Tool } from "@/core";
import { seed } from "./seed";

export * from "./share";

export function getSlotDefs(): SlotDef[] {
  return seed().slots.slots;
}

export function getTools(): Tool[] {
  return [...seed().tools.values()];
}

export function getPeople(): Person[] {
  return [...seed().people.values()];
}

export function listPersonSlugs(): string[] {
  return [...seed().stacksByPersonSlug.keys()];
}

export function getPersonBySlug(slug: string): Person | undefined {
  return getPeople().find((p) => p.slug === slug);
}

export function getPersonStackDoc(slug: string): StackDoc | undefined {
  return seed().stacksByPersonSlug.get(slug);
}

/** Expand any StackDoc (curated or anonymous) with the seed registry/tools/people. */
export function viewOf(doc: StackDoc, snapshotId: string | "current" = "current"): StackView {
  const s = seed();
  return toView(doc, snapshotId, s.tools, { slots: s.slots, people: s.people });
}

export function getPersonStackView(slug: string, snapshotId: string | "current" = "current"): StackView | undefined {
  const doc = getPersonStackDoc(slug);
  return doc ? viewOf(doc, snapshotId) : undefined;
}

/** Empty anonymous StackDoc for the builder. */
export function newAnonStackDoc(today: string = new Date().toISOString().slice(0, 10)): StackDoc {
  const id = `stk_anon_${Math.random().toString(36).slice(2, 10)}`;
  return {
    schema_version: "1.0",
    stack: {
      id,
      slug: id.replace(/_/g, "-"),
      owner: { type: "anon" },
      title: "My AI stack",
      listed: false,
      unofficial: false,
      default_variant: "layers",
      default_tone: "taste",
      owner_x_user_id: null,
      claimed_at: null,
    },
    snapshots: [{ id: "snp_1", as_of: today, is_current: true, source_kind: "user", entries: [] }],
  };
}
