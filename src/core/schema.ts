// zod schemas for stored data: StackDoc, slot registry, tools, people.
import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");
const id = z.string().regex(/^[a-z0-9][a-z0-9_.-]*$/, "lowercase id");
const shortNote = z.string().max(140);

export const TrendSchema = z.enum(["rising", "steady", "declining"]).nullable();
export const RoleSchema = z.enum(["primary", "secondary", "specific_tasks"]);
export const ConfidenceSchema = z.enum(["high", "medium", "low"]);
export const StanceSchema = z.enum(["first_person", "demo", "company_product", "praise", "advice"]);
/** Stances that count as evidence the person actually uses the tool. */
export const USAGE_STANCES = ["first_person", "demo", "advice"] as const;

// ---------- tools ----------
export const ToolKindSchema = z.enum([
  "model",
  "harness",
  "personal_agent",
  "device",
  "dictation",
  "memory_tool",
]);

export const ToolSchema = z.object({
  id,
  name: z.string().min(1),
  /** First kind is the primary kind (ToolView.kind). */
  kinds: z.array(ToolKindSchema).min(1),
  trend: TrendSchema,
  /** Absolute URL, or a same-origin path under public/ ("logos/<id>.png", see scripts/logos). */
  logo_url: z.union([z.string().url(), z.string().regex(/^logos\/[a-z0-9-]+\.png$/)]).nullable(),
  homepage: z.string().url().nullable().optional(),
  aliases: z.array(z.string()).optional(),
  /** true once a human verified name/homepage. */
  verified: z.boolean().default(false),
});
export const ToolsFileSchema = z.object({ schema_version: z.literal("1.0"), tools: z.array(ToolSchema) });

// ---------- slot registry ----------
export const FacetTypeSchema = z.enum(["tool_single", "tool_multi", "enum_single", "enum_multi", "text"]);

export const FacetDefSchema = z.object({
  key: id,
  label: z.string(),
  type: FacetTypeSchema,
  required: z.boolean().default(false),
  /** tool_* facets: allowed tool kinds. */
  tool_kinds: z.array(ToolKindSchema).optional(),
  /** tool_multi / enum_multi: max selections. */
  max: z.number().int().positive().optional(),
  /** tool facets: allow free-text version per selection (e.g. "5.5"). */
  version_free_text: z.boolean().optional(),
  /** tool facets: allow a free-text tool not in tools.json. */
  allow_custom: z.boolean().optional(),
  /** enum facets */
  options: z
    .array(z.object({ value: id, label: z.string(), hint: z.string().optional() }))
    .optional(),
  placeholder: z.string().optional(),
  /** Only shown/valid when another facet's enum value is one of `in`. */
  show_when: z.object({ facet: id, in: z.array(z.string()).min(1) }).optional(),
});

export const SlotDefSchema = z.object({
  key: id,
  label: z.string(),
  order: z.number().int(),
  description: z.string(),
  max_rigs: z.number().int().positive(),
  roles: z.array(RoleSchema).min(1),
  facets: z.array(FacetDefSchema).min(1),
});
export const SlotsFileSchema = z.object({ schema_version: z.literal("1.0"), slots: z.array(SlotDefSchema) });

// ---------- StackDoc ----------
export const ToolRefSchema = z
  .object({
    /** id from tools.json */
    tool: id.optional(),
    /** free-text tool name when not in tools.json */
    custom_name: z.string().min(1).max(60).optional(),
    version: z.string().max(24).optional(),
    detail: z.string().max(60).optional(),
  })
  .refine((r) => Boolean(r.tool) !== Boolean(r.custom_name), {
    message: "exactly one of tool / custom_name",
  });

export const FacetValueSchema = z.union([
  z.array(ToolRefSchema),
  z.object({ enum: z.string() }).strict(),
  z.object({ enums: z.array(z.string()) }).strict(),
  z.object({ text: z.string().max(80) }).strict(),
]);

export const RigSchema = z.object({
  role: RoleSchema,
  weight_pct: z.number().min(0).max(100).nullable().optional(),
  cost_monthly_usd: z.number().min(0).nullable().optional(),
  note: shortNote.optional(),
  facets: z.record(z.string(), FacetValueSchema),
});

export const EvidenceSchema = z.object({
  kind: z.enum(["x_post", "url", "video"]),
  post_id: z.string().regex(/^\d+$/).optional(),
  url: z.string().url(),
  posted_on: isoDate,
  stance: StanceSchema,
  /** Our own words. Never tweet text. */
  note: shortNote,
});

export const EntrySchema = z.object({
  slot: id,
  rigs: z.array(RigSchema).min(1),
  note: shortNote.optional(),
  // curated (celebrity) fields
  confidence: ConfidenceSchema.optional(),
  evidence: z.array(EvidenceSchema).optional(),
  carried_forward: z.boolean().optional(),
  last_confirmed: isoDate.optional(),
});

export const SnapshotSchema = z.object({
  id,
  as_of: isoDate,
  is_current: z.boolean(),
  source_kind: z.enum(["curated", "user", "import"]),
  entries: z.array(EntrySchema),
});

export const OwnerSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("person"), person_id: id }),
  z.object({
    type: z.literal("anon"),
    display_name: z.string().max(60).optional(),
    handle: z.string().max(30).optional(),
  }),
]);

export const StackSchema = z.object({
  id,
  slug: id,
  owner: OwnerSchema,
  title: z.string().min(1).max(120),
  listed: z.boolean(),
  unofficial: z.boolean(),
  default_variant: z.enum(["layers", "label", "kit"]),
  default_tone: z.enum(["taste", "meme"]),
  // reserved for claiming later
  owner_x_user_id: z.string().nullable().optional(),
  claimed_at: z.string().nullable().optional(),
});

export const StackDocSchema = z
  .object({
    schema_version: z.literal("1.0"),
    stack: StackSchema,
    snapshots: z.array(SnapshotSchema).min(1),
  })
  .superRefine((doc, ctx) => {
    const current = doc.snapshots.filter((s) => s.is_current).length;
    if (current !== 1) ctx.addIssue({ code: "custom", message: `exactly one is_current snapshot required, got ${current}` });
    const ids = new Set<string>();
    for (const s of doc.snapshots) {
      if (ids.has(s.id)) ctx.addIssue({ code: "custom", message: `duplicate snapshot id ${s.id}` });
      ids.add(s.id);
    }
  });

// ---------- people ----------
export const PersonSchema = z.object({
  id,
  slug: id,
  display_name: z.string().min(1),
  handle: z.string().optional(),
  /** X handle in its canonical casing (e.g. "AlexFinn"); drives the avatar and x.com links. */
  x_handle: z.string().regex(/^[A-Za-z0-9_]{1,15}$/).optional(),
  x_user_id: z.string().nullable().optional(),
  avatar_url: z.string().url().nullable(),
  /** Our own one-line description. */
  bio_note: shortNote.optional(),
  stack_id: id,
});
export const PeopleFileSchema = z.object({ schema_version: z.literal("1.0"), people: z.array(PersonSchema) });

export type Tool = z.infer<typeof ToolSchema>;
export type ToolKind = z.infer<typeof ToolKindSchema>;
export type FacetDef = z.infer<typeof FacetDefSchema>;
export type SlotDef = z.infer<typeof SlotDefSchema>;
export type ToolRef = z.infer<typeof ToolRefSchema>;
export type FacetValue = z.infer<typeof FacetValueSchema>;
export type Rig = z.infer<typeof RigSchema>;
export type Evidence = z.infer<typeof EvidenceSchema>;
export type Entry = z.infer<typeof EntrySchema>;
export type Snapshot = z.infer<typeof SnapshotSchema>;
export type StackDoc = z.infer<typeof StackDocSchema>;
export type Person = z.infer<typeof PersonSchema>;
