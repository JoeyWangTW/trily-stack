import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fixtures } from "@fixtures/index";
import { getPersonStackView } from "@/data";
import type { Format, StackView, Tone } from "@/core/types";
import { brand } from "@/config/brand";
import { label } from "./index";
import { clip, containsTools, slotBlocks, toolsByWeight, warnings } from "./model";

const tones: Tone[] = ["taste", "meme"];
const formats: Format[] = ["page", "og", "banner"];
const karpathy = getPersonStackView("karpathy");
const cases: { id: string; view: StackView }[] = [
  ...fixtures.map((f) => ({ id: f.id, view: f.view })),
  ...(karpathy ? [{ id: "karpathy", view: karpathy }] : []),
];

describe("label renderer", () => {
  it.each(cases.flatMap((c) => tones.flatMap((t) => formats.map((f) => [c.id, t, f] as const))))("%s / %s / %s renders", (id, tone, format) => {
    const view = cases.find((c) => c.id === id)!.view;
    const html = renderToStaticMarkup(createElement(label.components[tone], { view, format }));
    expect(html).toContain(brand.poweredBy);
    expect(html).not.toContain("grid");
    // Every filled slot label appears (the meme OG is a "Contains:" summary, not per-slot).
    if (tone === "meme" && format === "og") return;
    for (const s of view.slots) expect(html.toUpperCase()).toContain(s.label.toUpperCase());
  });

  it("shows calories only when cost is provided", () => {
    const full = fixtures.find((f) => f.id === "full")!.view;
    const short = fixtures.find((f) => f.id === "short")!.view;
    expect(renderToStaticMarkup(createElement(label.components.taste, { view: full, format: "page" }))).toContain("Calories");
    expect(renderToStaticMarkup(createElement(label.components.taste, { view: short, format: "page" }))).not.toContain("Calories");
  });

  it("collapses sections past 8 parts", () => {
    const full = fixtures.find((f) => f.id === "full")!.view;
    const memory = slotBlocks(full, 8).find((s) => s.key === "memory")!;
    expect(memory.rigs.flatMap((r) => r.facets.flatMap((f) => f.parts)).length).toBe(8);
    expect(memory.hidden).toBe(3);
  });

  it("orders ingredients by weight and footnotes celebrities", () => {
    const full = fixtures.find((f) => f.id === "full")!.view;
    expect(toolsByWeight(full)[0]!.part.label).toBe("Claude Opus 5.5");
    if (karpathy) expect(renderToStaticMarkup(createElement(label.components.taste, { view: karpathy, format: "page" }))).toContain("Compiled from public posts");
  });

  it("meme contains debate bait and fine print without hashtags", () => {
    for (const c of cases) {
      expect(containsTools(c.view).shown.length).toBeGreaterThan(0);
      expect(warnings(c.view).length).toBeGreaterThan(0);
      for (const t of tones) {
        const copy = label.shareCopy[t](c.view);
        expect(copy).not.toMatch(/#\w/);
        expect(copy.split("\n")[0]!.length).toBeLessThan(280);
      }
    }
  });

  it("clips long names", () => {
    expect(clip("Experimental Frontier Reasoning Model", 12)).toBe("Experimenta…");
    expect(clip("Codex", 12)).toBe("Codex");
  });
});
