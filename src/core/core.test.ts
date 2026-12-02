import { describe, expect, it } from "vitest";
import slotsJson from "@seed/slots.json";
import toolsJson from "@seed/tools.json";
import peopleJson from "@seed/people.json";
import karpathyJson from "@seed/people/karpathy.json";
import {
  PeopleFileSchema,
  StackDocSchema,
  buildToolIndex,
  contentHash,
  diffSnapshots,
  isStale,
  loadSlotRegistry,
  pickSnapshot,
  toView,
  validateDoc,
  type StackDoc,
} from "@/core";

const registry = loadSlotRegistry(slotsJson);
const tools = buildToolIndex(toolsJson);
const people = new Map(PeopleFileSchema.parse(peopleJson).people.map((p) => [p.id, p]));
const karpathy = StackDocSchema.parse(karpathyJson);

describe("seed data", () => {
  it("has the 4 starting slots in order", () => {
    expect(registry.slots.map((s) => s.key)).toEqual(["coding_agent", "personal_agent", "dictation", "memory"]);
    expect(registry.byKey.get("coding_agent")!.max_rigs).toBe(3);
    expect(registry.byKey.get("personal_agent")!.max_rigs).toBe(2);
  });
  it("tools have unique ids and a known trend", () => {
    expect(tools.size).toBeGreaterThanOrEqual(40);
    expect(tools.get("cursor")!.trend).toBe("declining");
    expect(tools.get("codex")!.trend).toBe("rising");
  });
  it("karpathy doc validates against registry + tools", () => {
    expect(validateDoc(karpathy, registry, tools)).toEqual([]);
  });
});

describe("schema", () => {
  it("rejects zero or two current snapshots", () => {
    const two = structuredClone(karpathyJson) as StackDoc;
    two.snapshots.forEach((s) => (s.is_current = true));
    expect(StackDocSchema.safeParse(two).success).toBe(false);
    const none = structuredClone(karpathyJson) as StackDoc;
    none.snapshots.forEach((s) => (s.is_current = false));
    expect(StackDocSchema.safeParse(none).success).toBe(false);
  });
  it("rejects evidence notes over 140 chars", () => {
    const bad = structuredClone(karpathyJson) as StackDoc;
    bad.snapshots[0]!.entries[0]!.evidence![0]!.note = "x".repeat(141);
    expect(StackDocSchema.safeParse(bad).success).toBe(false);
  });
  it("tool ref needs exactly one of tool / custom_name", () => {
    const bad = structuredClone(karpathyJson) as StackDoc;
    bad.snapshots[1]!.entries[0]!.rigs[0]!.facets.harness = [{ tool: "codex", custom_name: "X" }];
    expect(StackDocSchema.safeParse(bad).success).toBe(false);
  });
});

describe("validateDoc", () => {
  it("flags device without local/vps runs_on, bad kinds and too many rigs", () => {
    const doc = structuredClone(karpathy);
    const snap = doc.snapshots[1]!;
    snap.entries.push({
      slot: "personal_agent",
      confidence: "low",
      rigs: [{ role: "primary", facets: { agent: [{ tool: "cursor" }], runs_on: { enum: "cloud_hosted" }, device: [{ tool: "mac-mini" }] } }],
    });
    snap.entries[0]!.rigs.push(
      { role: "secondary", facets: { harness: [{ tool: "codex" }] } },
      { role: "specific_tasks", facets: { harness: [{ tool: "codex" }] } },
      { role: "specific_tasks", facets: { harness: [{ tool: "codex" }] } },
    );
    const msgs = validateDoc(doc, registry, tools).map((i) => i.message);
    expect(msgs).toContain("too many rigs (max 3)");
    expect(msgs.some((m) => m.startsWith("only allowed when runs_on"))).toBe(true);
    expect(msgs).toContain("tool cursor kind not allowed");
  });
});

describe("toView", () => {
  const view = toView(karpathy, "current", tools, { people });

  it("expands the current snapshot", () => {
    expect(view.as_of).toBe("2026-11-01");
    expect(view.owner).toEqual({ kind: "person", display_name: "Andrej Karpathy", handle: "karpathy", unofficial: true });
    expect(view.slots.map((s) => s.key)).toEqual(["coding_agent", "dictation"]);
    const rig = view.slots[0]!.rigs[0]!;
    expect(rig.parts.map((p) => p.label)).toEqual(["Claude Opus 5.5", "Claude Code", "Desktop app"]);
    expect(rig.weight_pct).toBeUndefined();
    expect(view.stats).toEqual({ filled_slots: 2, tool_count: 3 });
  });

  it("is JSON-serializable and has a stable rev", () => {
    expect(JSON.parse(JSON.stringify(view))).toEqual(view);
    expect(toView(karpathy, "current", tools, { people }).rev).toBe(view.rev);
    const { rev, ...rest } = view;
    expect(rev).toBe(contentHash(rest));
  });

  it("includes changes since the previous snapshot", () => {
    expect(view.changes_since_previous).toEqual({
      from: "2025-08-24",
      added: [],
      removed: ["Cursor", "Codex"],
      replaced: [{ from: "GPT 5 Pro", to: "Claude Opus 5.5" }],
    });
  });

  it("orders rigs by role and has no diff for the oldest snapshot", () => {
    const old = toView(karpathy, "snp_karpathy_2025_08", tools, { people });
    expect(old.slots[0]!.rigs.map((r) => r.role)).toEqual(["primary", "secondary", "specific_tasks"]);
    expect(toView(karpathy, "snp_karpathy_2025_02", tools, { people }).changes_since_previous).toBeUndefined();
  });

  it("falls back for unknown snapshot / custom tools", () => {
    expect(() => toView(karpathy, "nope", tools)).toThrow();
    const doc = structuredClone(karpathy);
    doc.snapshots.find((s) => s.is_current)!.entries[0]!.rigs[0]!.facets.harness = [{ custom_name: "My Harness" }];
    const v = toView(doc, "current", tools);
    const part = v.slots[0]!.rigs[0]!.parts[1]!;
    expect(part.tool).toEqual({ id: "custom:my-harness", name: "My Harness", logo_url: null, kind: "harness", trend: null });
  });
});

describe("diffSnapshots", () => {
  it("treats version bumps as replacements", () => {
    const a = structuredClone(pickSnapshot(karpathy, "current"));
    const b = structuredClone(a);
    (b.entries[0]!.rigs[0]!.facets.model as { tool: string; version: string }[])[0]!.version = "6";
    b.entries.push({ slot: "memory", rigs: [{ role: "primary", facets: { tools: [{ tool: "obsidian" }] } }] });
    expect(diffSnapshots(a, b, tools, registry)).toEqual({
      from: a.as_of,
      added: ["Obsidian"],
      removed: [],
      replaced: [{ from: "Claude Opus 5.5", to: "Claude Opus 6" }],
    });
  });
});

describe("isStale", () => {
  it("greys out carried-forward entries older than 12 months", () => {
    const entry = pickSnapshot(karpathy, "current").entries.find((e) => e.slot === "dictation")!;
    expect(isStale(entry, "2026-11-01")).toBe(true);
    expect(isStale(entry, "2025-08-24")).toBe(false);
    expect(isStale({ last_confirmed: "2020-01-01" }, "2026-01-01")).toBe(false);
  });
  it("toView flags parts of stale carried-forward entries", () => {
    const view = toView(karpathy, "current", tools, { slots: registry, people });
    const dictation = view.slots.find((s) => s.key === "dictation")!;
    expect(dictation.rigs.flatMap((r) => r.parts).every((p) => p.stale === true)).toBe(true);
    const coding = view.slots.find((s) => s.key === "coding_agent")!;
    expect(coding.rigs.flatMap((r) => r.parts).some((p) => p.stale)).toBe(false);
  });
});
