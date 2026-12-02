import { describe, expect, it } from "vitest";
import { StackDocSchema, type Rig, type StackDoc } from "@/core";
import { decodeShareHash, getPeople, getSlotDefs, getTools, newAnonStackDoc, shareUrl, viewOf } from "@/data";
import {
  handleError, hasErrors, intentText, normalizeDoc, remixCopy, setSlotRigs, slotStatuses, sortToolsByPrior, toggleRef, toolsFor, validateForSave, xIntentUrl,
} from "./model";

const slots = [...getSlotDefs()].sort((a, b) => a.order - b.order);
const registry = { slots, byKey: new Map(slots.map((s) => [s.key, s])) };
const tools = getTools();
const toolIndex = new Map(tools.map((t) => [t.id, t]));
const people = getPeople();
const slot = (k: string) => registry.byKey.get(k)!;
const facet = (k: string, f: string) => slot(k).facets.find((x) => x.key === f)!;

function draft(name = "Ada"): StackDoc {
  let doc = newAnonStackDoc("2026-12-01");
  doc = { ...doc, stack: { ...doc.stack, owner: { type: "anon", display_name: name, handle: "@ada_dev" } } };
  for (const s of slots) doc = setSlotRigs(doc, s.key, [{ role: s.roles[0]!, facets: {} }]);
  return doc;
}

describe("tool ordering", () => {
  it("puts rising first and declining last, keeping file order inside a trend", () => {
    const harness = toolsFor(tools, facet("coding_agent", "harness"));
    const trends = harness.map((t) => t.trend ?? "steady");
    expect(trends.indexOf("declining")).toBeGreaterThan(trends.lastIndexOf("steady"));
    expect(trends.lastIndexOf("rising")).toBeLessThan(trends.indexOf("steady"));
    expect(sortToolsByPrior([])).toEqual([]);
  });
  it("offers tools by any of their kinds (Codex is also a personal agent)", () => {
    expect(toolsFor(tools, facet("personal_agent", "agent")).some((t) => t.id === "codex")).toBe(true);
  });
});

describe("handles", () => {
  it("rejects seeded celebrity handles case-insensitively", () => {
    const celeb = people.find((p) => p.handle)!.handle!;
    expect(handleError(`@${celeb.toUpperCase()}`, people)).toMatch(/curated profile/);
    expect(handleError(`https://x.com/${celeb}`, people)).toMatch(/curated profile/);
  });
  it("accepts empty and normal handles, rejects junk", () => {
    expect(handleError("", people)).toBeNull();
    expect(handleError("@someone_new", people)).toBeNull();
    expect(handleError("not a handle!", people)).not.toBeNull();
  });
});

describe("normalize + save", () => {
  it("drops untouched slots and produces a valid doc that round-trips through the share URL", () => {
    let doc = draft();
    const coding = slot("coding_agent");
    let rig: Rig = { role: "primary", facets: {} };
    rig = toggleRef(rig, facet("coding_agent", "model"), { tool: "claude-opus", version: " 5.5 " });
    rig = toggleRef(rig, facet("coding_agent", "harness"), { tool: "claude-code" });
    rig = { ...rig, facets: { ...rig.facets, client: { enum: "cli" } }, cost_monthly_usd: 200, weight_pct: 70, note: "  daily driver " };
    let rig2: Rig = { role: "secondary", facets: {} };
    rig2 = toggleRef(rig2, facet("coding_agent", "harness"), { custom_name: "My Harness" });
    doc = setSlotRigs(doc, coding.key, [rig, rig2]);
    let dict: Rig = { role: "primary", facets: {} };
    dict = toggleRef(dict, facet("dictation", "tool"), { tool: "wispr-flow" });
    doc = setSlotRigs(doc, "dictation", [dict]);
    doc = setSlotRigs(doc, "memory", [{ role: "primary", facets: { methods: { enums: ["instruction_files"] }, tools: [] } }]);

    const n = normalizeDoc(doc, registry);
    expect(n.stack.title).toBe("Ada's AI stack");
    expect(n.stack.owner).toEqual({ type: "anon", display_name: "Ada", handle: "ada_dev" });
    const entries = n.snapshots[0]!.entries;
    expect(entries.map((e) => e.slot)).toEqual(["coding_agent", "dictation", "memory"]);
    expect(entries[0]!.rigs[0]!.facets.model).toEqual([{ tool: "claude-opus", version: "5.5" }]);
    expect(entries[0]!.rigs[0]!.note).toBe("daily driver");
    expect(entries[2]!.rigs[0]!.facets.tools).toBeUndefined();
    expect(validateForSave(n, registry, toolIndex, people)).toEqual({ slots: {} });
    expect(StackDocSchema.safeParse(n).success).toBe(true);

    const url = shareUrl(n, "https://example.test/base");
    const back = decodeShareHash(url.slice(url.indexOf("#")));
    expect(back).toEqual(n);
    const view = viewOf(back!);
    expect(view.stats.filled_slots).toBe(3);
    expect(view.stats.cost_monthly_usd).toBe(200);
    expect(view.slots[0]!.rigs[1]!.parts[0]!.label).toBe("My Harness");
  });

  it("requires a name, at least one slot and required facets", () => {
    const empty = normalizeDoc(draft(""), registry);
    const e = validateForSave(empty, registry, toolIndex, people);
    expect(e.name).toBeDefined();
    expect(e.general).toBeDefined();

    const doc = setSlotRigs(draft(), "personal_agent", [{ role: "primary", facets: { runs_on: { enum: "cloud_hosted" } } }]);
    const e2 = validateForSave(normalizeDoc(doc, registry), registry, toolIndex, people);
    expect(e2.slots.personal_agent).toMatch(/Pick an agent/);
  });

  it("drops a device that is hidden by runs_on", () => {
    const doc = setSlotRigs(draft(), "personal_agent", [{
      role: "primary",
      facets: { agent: [{ tool: "openclaw" }], runs_on: { enum: "cloud_hosted" }, device: [{ tool: "mac-mini" }] },
    }]);
    const n = normalizeDoc(doc, registry);
    expect(n.snapshots[0]!.entries[0]!.rigs[0]!.facets.device).toBeUndefined();
    expect(validateForSave(n, registry, toolIndex, people)).toEqual({ slots: {} });
  });

  it("respects tool max and single-tool replacement", () => {
    const f = facet("coding_agent", "model");
    let rig: Rig = { role: "primary", facets: {} };
    for (const id of ["gpt", "gemini", "grok"]) rig = toggleRef(rig, f, { tool: id });
    expect((rig.facets.model as unknown[]).length).toBe(2);
    const single = facet("dictation", "tool");
    let d: Rig = { role: "primary", facets: {} };
    d = toggleRef(toggleRef(d, single, { tool: "wispr-flow" }), single, { tool: "superwhisper" });
    expect(d.facets.tool).toEqual([{ tool: "superwhisper" }]);
  });

  it("remix gets a fresh id and a single current snapshot", () => {
    const n = normalizeDoc(setSlotRigs(draft(), "dictation", [{ role: "primary", facets: { tool: [{ tool: "wispr-flow" }] } }]), registry);
    const copy = remixCopy(n, "2026-12-02");
    expect(copy.stack.id).not.toBe(n.stack.id);
    expect(copy.snapshots).toHaveLength(1);
    expect(StackDocSchema.safeParse(copy).success).toBe(true);
  });
});

describe("X intent", () => {
  it("strips the renderer's trailing link and puts the real share URL in url", () => {
    expect(intentText("My stack. powered by X\nhttps://example.test/build/")).toBe("My stack. powered by X");
    const u = new URL(xIntentUrl("hi there", "https://example.test/s/#d=abc"));
    expect(u.origin + u.pathname).toBe("https://x.com/intent/tweet");
    expect(u.searchParams.get("url")).toBe("https://example.test/s/#d=abc");
  });
});

describe("slot readiness counter", () => {
  const statuses = (doc: StackDoc) => slotStatuses(doc, registry, toolIndex, people);
  const save = (doc: StackDoc) => validateForSave(normalizeDoc(doc, registry), registry, toolIndex, people);

  it("counts untouched slots as empty, not filled", () => {
    expect(Object.values(statuses(draft()))).toEqual(["empty", "empty", "empty", "empty"]);
  });

  it("flags a started personal agent with runs on + device but no agent, and Save agrees", () => {
    let doc = setSlotRigs(draft(), "personal_agent", [{ role: "primary", facets: { runs_on: { enum: "local_machine" }, device: [{ tool: "mac-mini" }] } }]);
    doc = setSlotRigs(doc, "dictation", [{ role: "primary", facets: { tool: [{ tool: "wispr-flow" }] } }]);
    const st = statuses(doc);
    expect(st.personal_agent).toBe("attention");
    expect(st.dictation).toBe("ready");
    expect(save(doc).slots.personal_agent).toMatch(/agent/i);
    expect(save(doc).slots.dictation).toBeUndefined();
  });

  it("needs a model or harness in every coding rig (client alone is not enough)", () => {
    const clientOnly = setSlotRigs(draft(), "coding_agent", [{ role: "primary", facets: { client: { enum: "cli" } } }]);
    expect(statuses(clientOnly).coding_agent).toBe("attention");
    expect(save(clientOnly).slots.coding_agent).toMatch(/model or a harness/);
    const withHarness = setSlotRigs(draft(), "coding_agent", [{ role: "primary", facets: { harness: [{ tool: "codex" }], client: { enum: "cli" } } }]);
    expect(statuses(withHarness).coding_agent).toBe("ready");
  });

  it("memory is ready with methods; ready slots alone let Save pass", () => {
    const doc = setSlotRigs(draft(), "memory", [{ role: "primary", facets: { methods: { enums: ["notes_vault"] } } }]);
    expect(statuses(doc).memory).toBe("ready");
    expect(hasErrors(save(doc))).toBe(false);
  });
});
