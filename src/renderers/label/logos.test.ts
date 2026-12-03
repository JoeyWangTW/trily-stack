import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fixtures } from "@fixtures/index";
import { getPersonStackView } from "@/data";
import type { Format, StackView, Tone } from "@/core/types";
import { brand } from "@/config/brand";
import { label, labelComponent, labelLogoComponents } from "./index";
import { budgetGroups, ingredientTiles, logoGroups, wrapName, type LogoLayout } from "./logos";

const tones: Tone[] = ["taste", "meme"];
const formats: Format[] = ["page", "og", "banner"];
const layouts: Exclude<LogoLayout, "current">[] = ["a", "b"];
const full = fixtures.find((f) => f.id === "full")!.view;
const karpathy = getPersonStackView("karpathy");
const cases: { id: string; view: StackView }[] = [
  ...fixtures.map((f) => ({ id: f.id, view: f.view })),
  ...(karpathy ? [{ id: "karpathy", view: karpathy }] : []),
];

/** Minimum logo size (px) of the large-logo tiles per format; the shipped label uses 18-28px. */
const MIN_LOGO: Record<Format, number> = { page: 54, og: 46, banner: 38 };

const render = (logos: LogoLayout, tone: Tone, view: StackView, format: Format) => renderToStaticMarkup(createElement(labelComponent(logos, tone), { view, format }));

/** Logo tiles by tool name: the logo <img> size (null for a letter badge) and whether the tile is faded as stale. */
function tiles(html: string): Map<string, { size: number | null; src: string | null; stale: boolean }> {
  const out = new Map<string, { size: number | null; src: string | null; stale: boolean }>();
  const re = /<div data-logo-tile="([^"]+)"( data-stale="true")? style="([^"]*)">/g;
  const starts = [...html.matchAll(re)];
  starts.forEach((m, i) => {
    const body = html.slice(m.index! + m[0].length, starts[i + 1]?.index ?? html.length);
    const img = /<img src="([^"]+)" width="(\d+)"/.exec(body);
    out.set(m[1]!.replace(/&amp;/g, "&"), { size: img ? Number(img[2]) : null, src: img?.[1] ?? null, stale: !!m[2] && m[3]!.includes("opacity:0.45") });
  });
  return out;
}

describe("label large-logo alternatives", () => {
  it("leaves the shipped label as the default", () => {
    expect(labelLogoComponents.current).toBe(label.components);
    for (const c of cases)
      for (const tone of tones)
        for (const format of formats) {
          const html = renderToStaticMarkup(createElement(label.components[tone], { view: c.view, format }));
          expect(render("current", tone, c.view, format)).toBe(html);
          expect(html).not.toContain("data-logo-tile");
        }
  });

  describe.each(layouts.flatMap((l) => tones.map((t) => [l, t] as const)))("layout %s / %s", (logos, tone) => {
    it.each(cases.flatMap((c) => formats.map((f) => [c.id, f] as const)))("%s / %s renders large logos", (id, format) => {
      const view = cases.find((c) => c.id === id)!.view;
      const html = render(logos, tone, view, format);
      expect(html).toContain(brand.poweredBy);
      expect(html).toContain(`data-logo-panel="${logos}"`);
      const t = tiles(html);
      if (!ingredientTiles(view).tools.length) return;
      expect(t.size).toBeGreaterThan(0);
      for (const [name, tile] of t) {
        if (tile.size == null) continue; // letter badge for a tool without a logo file
        expect(tile.size, name).toBeGreaterThanOrEqual(MIN_LOGO[format]);
        expect(tile.src).toMatch(/\/logos\/[\w.-]+\.png$/);
      }
    });

    it("shows every tool of a multi-tool category on the page", () => {
      const t = tiles(render(logos, tone, full, "page"));
      const coding = logoGroups(full).find((g) => g.key === "coding_agent")!;
      expect(coding.tools.length).toBeGreaterThan(3);
      const expected = logos === "a" ? logoGroups(full).flatMap((g) => g.tools) : ingredientTiles(full).tools;
      for (const p of expected) expect(t.has(p.label), p.label).toBe(true);
      for (const p of coding.tools) expect(t.get(p.label)?.src, p.label).toContain("/logos/");
    });

    it("greys a stale tool, logo included", () => {
      if (!karpathy) return;
      for (const format of formats) {
        const t = tiles(render(logos, tone, karpathy, format));
        const sw = t.get("Superwhisper");
        if (!sw) continue; // fixed frames may fold it into "+N"
        expect(sw.stale).toBe(true);
        expect(sw.src).toContain("/logos/superwhisper.png");
      }
      const page = render(logos, tone, karpathy, "page");
      expect(tiles(page).get("Superwhisper")?.stale).toBe(true);
      expect(page.toLowerCase()).toContain("may be out of date");
      expect(tiles(page).get("Claude Code")?.stale).toBe(false);
    });

    it("gives non-tool values no logo tile", () => {
      for (const view of [full, ...(karpathy ? [karpathy] : [])])
        for (const format of formats) {
          const t = tiles(render(logos, tone, view, format));
          for (const name of ["Desktop app", "Voice chat", "Instruction files", "Dictation"]) expect(t.has(name), `${name} ${format}`).toBe(false);
        }
    });

    it("falls back to a letter badge for a tool without a logo file", () => {
      const noLogos = fixtures.find((f) => f.id === "no-logos")!.view;
      const zeta = tiles(render(logos, tone, noLogos, "page")).get("Zeta 1.0");
      expect(zeta).toBeDefined();
      expect(zeta!.src).toBeNull();
    });
  });

  it("budgets rows and folds the overflow into +N", () => {
    const groups = logoGroups(full);
    const fitted = budgetGroups(groups, groups.length, 3);
    for (const g of fitted) {
      expect(g.shown.length + (g.hidden ? 1 : 0)).toBeLessThanOrEqual(3);
      expect(g.shown.length + g.hidden).toBe(g.tools.length);
    }
  });

  it("wraps tile names on words and clips with an ellipsis", () => {
    expect(wrapName("Claude Opus 5.5", 10, 2)).toBe("Claude Opus 5.5");
    expect(wrapName("NotebookLM", 8, 2)).toBe("Noteboo…");
    expect(wrapName("VPS (Hetzner CX22) Falkenstein", 9, 2)).toBe("VPS (Hetzner…");
  });
});
