// Logos, method-only stacks, stale parts and long kit names, across all renderers.
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import toolsJson from "@seed/tools.json";
import { fixtures } from "@fixtures/index";
import { renderers } from "@/renderers";
import type { Format, PartView, StackView, Tone, ToolView } from "@/core/types";
import { STALE_NOTE, ToolBadge, itemCount, itemsLabel, stackItems } from "./shared";
import { buildRunners, nameFontSize, charsFor, wrapLines } from "./kit/model";
import { partCount } from "./kit/meme";
import { ingredients } from "./label/model";
import { buildLayers } from "./layers/model";

type El = ReactElement<{ style?: Record<string, unknown>; children?: ReactNode; src?: string }>;

/** Expand function components; collect host elements and text. */
function flatten(node: ReactNode, els: El[] = [], text: string[] = []): { els: El[]; text: string } {
  if (Array.isArray(node)) node.forEach((n) => flatten(n, els, text));
  else if (typeof node === "string" || typeof node === "number") text.push(String(node));
  else if (isValidElement(node)) {
    const el = node as El;
    if (typeof el.type === "function") flatten((el.type as (p: unknown) => ReactNode)(el.props), els, text);
    else {
      els.push(el);
      flatten(el.props.children, els, text);
    }
  }
  return { els, text: text.join(" ") };
}

const tones: Tone[] = ["taste", "meme"];
const formats: Format[] = ["page", "og", "banner"];
const base = fixtures.find((f) => f.id === "short")!.view;

function view(slots: StackView["slots"], tool_count: number): StackView {
  return { ...base, slots, stats: { filled_slots: slots.length, tool_count }, changes_since_previous: undefined };
}

const methodOnly = view([{ key: "memory", label: "Memory", order: 4, rigs: [{ role: "primary", parts: [{ facet: "methods", label: "Instruction files" }, { facet: "shared_across_agents", label: "Yes" }] }] }], 0);

const tool = (id: string): ToolView => {
  const t = toolsJson.tools.find((x) => x.id === id)!;
  return { id: t.id, name: t.name, logo_url: t.logo_url, kind: t.kinds[0]!, trend: t.trend as ToolView["trend"] };
};
const stalePart = { facet: "harness", label: "Windsurf", tool: tool("windsurf"), stale: true } satisfies PartView;
const withStale = view(
  [{ key: "coding_agent", label: "Coding agent", order: 1, rigs: [{ role: "primary", parts: [{ facet: "harness", label: "Cursor", tool: tool("cursor") }, stalePart] }] }],
  2,
);

describe("logos", () => {
  it("every logo_url points at a committed 128x128 PNG", () => {
    const withLogo = toolsJson.tools.filter((t) => t.logo_url);
    expect(withLogo.length).toBeGreaterThan(30);
    for (const t of withLogo) {
      expect(t.logo_url).toBe(`logos/${t.id}.png`);
      const file = join(process.cwd(), "public", t.logo_url!);
      expect(existsSync(file), file).toBe(true);
      const png = readFileSync(file);
      expect(png.subarray(1, 4).toString()).toBe("PNG");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([128, 128]);
    }
  });

  it("ToolBadge draws the same-origin logo under the basePath, with a hidden letter fallback", () => {
    const { els } = flatten(ToolBadge({ tool: tool("cursor"), name: "Cursor", size: 20 }));
    const img = els.find((e) => e.type === "img")!;
    expect(img.props.src).toBe("/trily-stack/logos/cursor.png");
    expect(els.some((e) => e.type === "div" && e.props.style?.display === "none")).toBe(true);
  });

  it("ToolBadge falls back to a letter badge without a logo", () => {
    const { els, text } = flatten(ToolBadge({ name: "my tool", size: 20 }));
    expect(els.some((e) => e.type === "img")).toBe(false);
    expect(text).toBe("M");
  });

  it.each(tones.flatMap((t) => formats.map((f) => [t, f] as const)))("label %s/%s shows logos next to ingredients", (tone, format) => {
    const full = fixtures.find((f) => f.id === "full")!.view;
    const { els } = flatten(renderers.label.components[tone]({ view: full, format }));
    expect(els.filter((e) => e.type === "img" && String(e.props.src).startsWith("/trily-stack/logos/")).length).toBeGreaterThan(2);
  });

  it.each(["layers", "kit"] as const)("%s uses real logos", (id) => {
    const full = fixtures.find((f) => f.id === "full")!.view;
    for (const tone of tones) {
      const { els } = flatten(renderers[id].components[tone]({ view: full, format: "page" }));
      expect(els.some((e) => e.type === "img" && String(e.props.src).startsWith("/trily-stack/logos/"))).toBe(true);
    }
  });
});

describe("method-only slots", () => {
  it("count methods as items", () => {
    expect(itemCount(methodOnly)).toBe(1);
    expect(itemsLabel(methodOnly)).toBe("1 item");
    expect(stackItems(methodOnly).map((p) => p.label)).toEqual(["Instruction files"]);
    expect(itemsLabel(fixtures.find((f) => f.id === "short")!.view)).toMatch(/tools$/);
  });

  it("label lists the method as an ingredient", () => {
    expect(ingredients(methodOnly)).toBe("Instruction files");
    for (const tone of tones)
      for (const format of formats) {
        const { text } = flatten(renderers.label.components[tone]({ view: methodOnly, format }));
        expect(text).not.toContain("None declared");
        expect(text).not.toMatch(/\b0 tools\b/);
      }
  });

  it("kit shows 1 part, not 0", () => {
    const runners = buildRunners(methodOnly);
    expect(runners[0]!.parts.map((p) => p.name)).toEqual(["Instruction files"]);
    expect(partCount(runners)).toBe(1);
    const { text } = flatten(renderers.kit.components.meme({ view: methodOnly, format: "page" }));
    expect(text).toContain("PART! NO GLUE!");
    expect(text).not.toContain("PARTS! NO GLUE!");
  });

  it("layers say 1 item", () => {
    expect(buildLayers(methodOnly)).toHaveLength(1);
    const { text } = flatten(renderers.layers.components.taste({ view: methodOnly, format: "page" }));
    expect(text).toContain("1 item · 1 layer");
    expect(renderers.layers.shareCopy.meme(methodOnly)).toContain("1 item,");
  });
});

describe("stale parts", () => {
  it.each(["layers", "label", "kit"] as const)("%s fades stale parts and marks them", (id) => {
    for (const tone of tones) {
      const { els, text } = flatten(renderers[id].components[tone]({ view: withStale, format: "page" }));
      expect(text.toLowerCase()).toContain(STALE_NOTE);
      expect(els.some((e) => e.props.style?.opacity === 0.45)).toBe(true);
    }
  });

  it("fresh stacks have no stale marker", () => {
    const { text } = flatten(renderers.label.components.taste({ view: base, format: "page" }));
    expect(text).not.toContain(STALE_NOTE);
  });
});

describe("kit long names", () => {
  it.each(["Superwhisper", "NotebookLM", "GitHub Copilot", "claude-mem", "Antigravity"])("%s shows in full after shrinking", (name) => {
    for (const [upper, ratio] of [
      [true, 0.76],
      [false, 0.62],
    ] as const) {
      const n = upper ? name.toUpperCase() : name;
      const width = 120 * 0.83 - 8; // smallest role slot at s = 1
      const fs = nameFontSize(n, width, 13, ratio);
      expect(fs).toBeLessThanOrEqual(13);
      expect(wrapLines(n, charsFor(width, fs, ratio), 2).join(" ")).toBe(n);
    }
  });

  it("only very long words are still truncated", () => {
    const n = "SUPERCALIFRAGILISTICEXPIALIDOCIOUS";
    const fs = nameFontSize(n, 92, 13, 0.76);
    expect(wrapLines(n, charsFor(92, fs, 0.76), 2).join(" ")).toContain("…");
  });
});
