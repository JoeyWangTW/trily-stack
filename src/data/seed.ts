// Curated data, imported at build time from data/seed/. Swap this module for Supabase later;
// UI and renderers only use the functions exported from src/data/index.ts.
import slotsJson from "@seed/slots.json";
import toolsJson from "@seed/tools.json";
import peopleJson from "@seed/people.json";
import { personStackDocs } from "@seed/people/index";
import {
  PeopleFileSchema,
  StackDocSchema,
  buildToolIndex,
  loadSlotRegistry,
  type Person,
  type SlotRegistry,
  type StackDoc,
  type ToolIndex,
} from "@/core";

interface Seed {
  slots: SlotRegistry;
  tools: ToolIndex;
  people: ReadonlyMap<string, Person>;
  stacksByPersonSlug: ReadonlyMap<string, StackDoc>;
}

let cache: Seed | undefined;

export function seed(): Seed {
  if (cache) return cache;
  const slots = loadSlotRegistry(slotsJson);
  const tools = buildToolIndex(toolsJson);
  const peopleList = PeopleFileSchema.parse(peopleJson).people;
  const people = new Map(peopleList.map((p) => [p.id, p]));
  const docs = personStackDocs.map((d) => StackDocSchema.parse(d));
  const stacksByPersonSlug = new Map<string, StackDoc>();
  for (const p of peopleList) {
    const doc = docs.find((d) => d.stack.id === p.stack_id);
    if (!doc) throw new Error(`no StackDoc ${p.stack_id} for person ${p.slug}`);
    stacksByPersonSlug.set(p.slug, doc);
  }
  cache = { slots, tools, people, stacksByPersonSlug };
  return cache;
}
