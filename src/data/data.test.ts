import { describe, expect, it } from "vitest";
import { fixtures } from "@fixtures/index";
import { StackDocSchema, validateDoc, loadSlotRegistry, buildToolIndex } from "@/core";
import slotsJson from "@seed/slots.json";
import toolsJson from "@seed/tools.json";
import {
  decodeShareHash,
  encodeStackDoc,
  getPersonStackView,
  listPersonSlugs,
  newAnonStackDoc,
  shareUrl,
  viewOf,
} from "@/data";

describe("data layer", () => {
  it("lists karpathy and builds his view", () => {
    expect(listPersonSlugs()).toContain("karpathy");
    expect(getPersonStackView("karpathy")!.title).toBe("Andrej Karpathy's AI stack");
  });

  it("round-trips a StackDoc through the share hash", () => {
    const doc = fixtures.find((f) => f.id === "full")!.doc;
    const url = shareUrl(doc, "https://example.test");
    expect(url.startsWith("https://example.test/s/#d=")).toBe(true);
    expect(decodeShareHash(new URL(url).hash)).toEqual(StackDocSchema.parse(doc));
    expect(decodeShareHash("#d=garbage")).toBeNull();
    expect(decodeShareHash("")).toBeNull();
    expect(encodeStackDoc(doc).length).toBeLessThan(4000);
  });

  it("new anon docs are valid", () => {
    expect(StackDocSchema.safeParse(newAnonStackDoc("2026-12-01")).success).toBe(true);
  });
});

describe("fixtures", () => {
  const registry = loadSlotRegistry(slotsJson);
  const tools = buildToolIndex(toolsJson);
  it.each(fixtures.map((f) => [f.id, f] as const))("%s doc is valid and view is up to date (pnpm fixtures)", (_id, f) => {
    const doc = StackDocSchema.parse(f.doc);
    expect(validateDoc(doc, registry, tools)).toEqual([]);
    expect(viewOf(doc)).toEqual(f.view);
  });
  it("covers the required shapes", () => {
    const byId = Object.fromEntries(fixtures.map((f) => [f.id, f.view]));
    expect(byId.short!.stats.tool_count).toBe(5);
    expect(byId.full!.slots).toHaveLength(4);
    expect(byId.full!.slots[0]!.rigs).toHaveLength(3);
    expect(byId.sparse!.slots).toHaveLength(1);
    const noLogoTools = byId["no-logos"]!.slots.flatMap((s) => s.rigs.flatMap((r) => r.parts.flatMap((p) => (p.tool ? [p.tool] : []))));
    expect(noLogoTools.every((t) => t.logo_url === null && t.id.startsWith("custom:"))).toBe(true);
  });
});
