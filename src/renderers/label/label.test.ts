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

  /** Chart-row values by label: whether a logo <img>/letter badge sits before the name, and whether it is faded as stale. */
  function chartParts(html: string): Map<string, { logo: string | null; badge: boolean; stale: boolean }> {
    const out = new Map<string, { logo: string | null; badge: boolean; stale: boolean }>();
    const re = /<div data-chart-part="([^"]+)"( data-stale="true")? style="([^"]*)">(.*?)<div style="display:flex;white-space:nowrap">/g;
    for (const m of html.matchAll(re)) {
      const src = /<img src="([^"]+)"/.exec(m[4]!)?.[1] ?? null;
      out.set(m[1]!.replace(/&amp;/g, "&"), { logo: src, badge: m[4]!.length > 0, stale: !!m[2] && m[3]!.includes("opacity:0.45") });
    }
    return out;
  }

  describe.each(tones)("chart-row logos (%s)", (tone) => {
    const render = (view: StackView, format: Format = "page") => renderToStaticMarkup(createElement(label.components[tone], { view, format }));

    it("puts the tool logo next to each tool value", () => {
      if (!karpathy) return;
      const parts = chartParts(render(karpathy));
      for (const [name, id] of [["Claude Opus 5.5", "claude-opus"], ["Claude Code", "claude-code"], ["Superwhisper", "superwhisper"]] as const)
        expect(parts.get(name)?.logo).toMatch(new RegExp(`/logos/${id}\\.png$`));
    });

    it("shows a logo per tool when a row lists several", () => {
      const full = fixtures.find((f) => f.id === "full")!.view;
      const parts = chartParts(render(full));
      expect(parts.get("Claude Opus 5.5")?.logo).toContain("/logos/claude-opus.png");
      expect(parts.get("GPT 5.5")?.logo).toContain("/logos/gpt.png");
      expect(parts.get("Claude Code")?.logo).toContain("/logos/claude-code.png");
      expect(parts.get("Codex")?.logo).toContain("/logos/codex.png");
    });

    it("greys a stale tool, logo included", () => {
      if (!karpathy) return;
      const sw = chartParts(render(karpathy)).get("Superwhisper");
      expect(sw?.stale).toBe(true);
      expect(sw?.logo).toContain("/logos/superwhisper.png");
      expect(chartParts(render(karpathy)).get("Claude Code")?.stale).toBe(false);
    });

    it("gives non-tool values no product logo", () => {
      const full = fixtures.find((f) => f.id === "full")!.view;
      const parts = chartParts(render(full));
      for (const name of ["Desktop app", "Voice chat", "Instruction files"]) {
        expect(parts.has(name)).toBe(true);
        expect(parts.get(name)!.badge).toBe(false);
      }
      if (karpathy) expect(chartParts(render(karpathy)).get("Dictation")?.badge).toBe(false);
    });

    it("falls back to a letter badge for a tool without a logo file", () => {
      const noLogos = fixtures.find((f) => f.id === "no-logos")!.view;
      const zeta = chartParts(render(noLogos)).get("Zeta 1.0");
      expect(zeta?.badge).toBe(true);
      expect(zeta?.logo).toBeNull();
    });
  });

  it("taste OG facts rows carry a logo per tool", () => {
    if (!karpathy) return;
    const parts = chartParts(renderToStaticMarkup(createElement(label.components.taste, { view: karpathy, format: "og" })));
    expect(parts.get("Claude Opus 5.5")?.logo).toContain("/logos/claude-opus.png");
    expect(parts.get("Claude Code")?.logo).toContain("/logos/claude-code.png");
    expect(parts.get("Desktop app")?.badge).toBe(false);
  });

  it("keeps logos in the INGREDIENTS list, a bit larger", () => {
    if (!karpathy) return;
    const taste = renderToStaticMarkup(createElement(label.components.taste, { view: karpathy, format: "page" }));
    const ing = taste.slice(taste.indexOf("INGREDIENTS:"));
    expect(ing).toMatch(/<img src="[^"]*\/logos\/claude-opus\.png" width="24" height="24"/);
    expect(ing).toMatch(/<img src="[^"]*\/logos\/superwhisper\.png" width="24"/);
    const meme = renderToStaticMarkup(createElement(label.components.meme, { view: karpathy, format: "page" }));
    const stickers = meme.slice(meme.indexOf(">INGREDIENTS<"));
    expect(stickers).toMatch(/<img src="[^"]*\/logos\/claude-code\.png" width="28" height="28"/);
  });

  it("clips long names", () => {
    expect(clip("Experimental Frontier Reasoning Model", 12)).toBe("Experimenta…");
    expect(clip("Codex", 12)).toBe("Codex");
  });
});
