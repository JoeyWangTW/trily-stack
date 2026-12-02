// Seed data checks beyond the zod shape. Used by `pnpm seed:validate` and scripts/seed/validate.test.ts.
import {
  PeopleFileSchema,
  StackDocSchema,
  ToolsFileSchema,
  USAGE_STANCES,
  buildToolIndex,
  loadSlotRegistry,
  validateDoc,
  type Issue,
} from "@/core";
import { xAvatarUrl } from "@/components/people/xAvatar";

export interface SeedInput {
  slots: unknown;
  tools: unknown;
  people: unknown;
  /** file name (without .json) -> raw StackDoc */
  docs: Record<string, unknown>;
  /** file names registered in data/seed/people/index.ts */
  registered: string[];
}

const usage = new Set<string>(USAGE_STANCES);

/** Homepage identity: host without www plus path, so product pages on a shared lab/vendor domain (anthropic.com/claude/opus, apple.com/mac-mini) stay distinct. */
function hostOf(url: string): string {
  const u = new URL(url);
  return `${u.hostname.replace(/^www\./, "").toLowerCase()}${u.pathname.replace(/\/+$/, "")}`;
}

export function checkTools(raw: unknown): Issue[] {
  const issues: Issue[] = [];
  const parsed = ToolsFileSchema.safeParse(raw);
  if (!parsed.success) return [{ path: "tools.json", message: parsed.error.message }];
  const ids = new Set<string>();
  const names = new Map<string, string>();
  const domains = new Map<string, string>();
  for (const t of parsed.data.tools) {
    const at = `tools.json:${t.id}`;
    if (ids.has(t.id)) issues.push({ path: at, message: "duplicate tool id" });
    ids.add(t.id);
    for (const n of [t.name, ...(t.aliases ?? [])]) {
      const key = n.toLowerCase();
      const other = names.get(key);
      if (other && other !== t.id) issues.push({ path: at, message: `name/alias "${n}" also used by ${other}` });
      names.set(key, t.id);
    }
    if (t.homepage) {
      const d = hostOf(t.homepage);
      const other = domains.get(d);
      if (other) issues.push({ path: at, message: `duplicate tool domain ${d} (also ${other})` });
      domains.set(d, t.id);
    }
  }
  return issues;
}

export function checkSeed(input: SeedInput): Issue[] {
  const issues: Issue[] = [...checkTools(input.tools)];
  const registry = loadSlotRegistry(input.slots);
  const tools = buildToolIndex(input.tools);
  const people = PeopleFileSchema.safeParse(input.people);
  if (!people.success) return [...issues, { path: "people.json", message: people.error.message }];

  const files = Object.keys(input.docs);
  for (const f of files) if (!input.registered.includes(f)) issues.push({ path: `people/${f}.json`, message: "not registered in people/index.ts" });
  for (const f of input.registered) if (!files.includes(f)) issues.push({ path: "people/index.ts", message: `registers missing file ${f}.json` });

  const slugs = new Set<string>();
  for (const person of people.data.people) {
    const at = `people/${person.slug}.json`;
    if (person.handle && !person.x_handle) issues.push({ path: "people.json", message: `${person.slug}: missing x_handle` });
    if (person.x_handle && person.handle && person.x_handle.toLowerCase() !== person.handle.toLowerCase())
      issues.push({ path: "people.json", message: `${person.slug}: x_handle ${person.x_handle} != handle ${person.handle}` });
    if (person.avatar_url && person.x_handle && person.avatar_url !== xAvatarUrl(person.x_handle))
      issues.push({ path: "people.json", message: `${person.slug}: avatar_url must be ${xAvatarUrl(person.x_handle)} (URLs only, never rehosted)` });
    if (slugs.has(person.slug)) issues.push({ path: "people.json", message: `duplicate slug ${person.slug}` });
    slugs.add(person.slug);
    const raw = input.docs[person.slug];
    if (!raw) {
      issues.push({ path: at, message: "missing StackDoc file" });
      continue;
    }
    const parsed = StackDocSchema.safeParse(raw);
    if (!parsed.success) {
      issues.push({ path: at, message: parsed.error.message });
      continue;
    }
    const doc = parsed.data;
    if (doc.stack.id !== person.stack_id) issues.push({ path: at, message: `stack.id ${doc.stack.id} != people.json stack_id ${person.stack_id}` });
    if (doc.stack.slug !== person.slug) issues.push({ path: at, message: "stack.slug must equal person slug" });
    if (doc.stack.owner.type !== "person" || doc.stack.owner.person_id !== person.id) issues.push({ path: at, message: "owner must be this person" });
    for (const i of validateDoc(doc, registry, tools)) issues.push({ path: `${at}:${i.path}`, message: i.message });

    const current = doc.snapshots.find((s) => s.is_current);
    const newest = [...doc.snapshots].sort((a, b) => b.as_of.localeCompare(a.as_of))[0];
    if (current && newest && current.as_of !== newest.as_of) issues.push({ path: at, message: "is_current must be the newest snapshot" });

    for (const snap of doc.snapshots) {
      for (const entry of snap.entries) {
        const ep = `${at}:${snap.id}.${entry.slot}`;
        const evidence = entry.evidence ?? [];
        if (entry.rigs.length > 0 && evidence.length === 0) issues.push({ path: ep, message: "non-empty entry without evidence" });
        if (evidence.length > 0 && !evidence.some((e) => usage.has(e.stance)))
          issues.push({ path: ep, message: "needs at least one usage evidence (company_product/praise are not usage)" });
        if (entry.confidence === "low") issues.push({ path: ep, message: "low confidence (hearsay) must not be published" });
        if (entry.last_confirmed && entry.last_confirmed > snap.as_of) issues.push({ path: ep, message: "last_confirmed after snapshot as_of" });
        for (const ev of evidence) {
          if (ev.posted_on > snap.as_of) issues.push({ path: ep, message: `evidence ${ev.url} is newer than the snapshot` });
          if (ev.kind !== "x_post") continue;
          if (!ev.post_id) {
            issues.push({ path: ep, message: `x_post without post_id: ${ev.url}` });
            continue;
          }
          const m = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/.exec(ev.url);
          if (!m) issues.push({ path: ep, message: `bad x_post url ${ev.url}` });
          else {
            if (m[2] !== ev.post_id) issues.push({ path: ep, message: `url ${ev.url} does not match post_id ${ev.post_id}` });
            if (person.handle && m[1]!.toLowerCase() !== person.handle.toLowerCase())
              issues.push({ path: ep, message: `url handle ${m[1]} is not @${person.handle}` });
          }
        }
      }
    }
  }
  return issues;
}
