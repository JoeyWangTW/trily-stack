import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fixtures } from "@fixtures/index";
import { brand } from "@/config/brand";
import type { Format, Tone } from "@/core/types";
import { kit } from "./index";
import { MAX_PARTS, allocate, buildRunners, fitParts, wrapLines } from "./model";

const tones: Tone[] = ["taste", "meme"];
const formats: Format[] = ["page", "og", "banner"];

describe("kit renderer", () => {
  it.each(fixtures.flatMap((f) => tones.flatMap((t) => formats.map((fmt) => [f.id, t, fmt] as const))))("%s / %s / %s renders", (fid, tone, format) => {
    const view = fixtures.find((f) => f.id === fid)!.view;
    const Comp = kit.components[tone];
    const html = renderToStaticMarkup(createElement(Comp, { view, format }));
    expect(html).toContain(brand.poweredBy);
    expect(html).not.toContain("undefined");
    expect(html).not.toContain("NaN");
  });

  it("numbers parts per runner and never renders empty slots", () => {
    for (const f of fixtures) {
      const runners = buildRunners(f.view);
      expect(runners.length).toBeLessThanOrEqual(f.view.slots.length);
      runners.forEach((r, i) => {
        expect(r.letter).toBe(String.fromCharCode(65 + i));
        expect(r.parts.length).toBeGreaterThan(0);
        r.parts.forEach((p, j) => expect(p.code).toBe(`${r.letter}${j + 1}`));
      });
    }
  });

  it("collapses to +N beyond 8 parts", () => {
    const full = buildRunners(fixtures.find((f) => f.id === "full")!.view)[0]!;
    const fit = fitParts(full.parts, 10_000, 1);
    expect(fit.shown.length).toBe(MAX_PARTS);
    expect(fit.overflow).toBe(full.parts.length - MAX_PARTS);
    const banner = allocate(buildRunners(fixtures.find((f) => f.id === "full")!.view), 1000, 0.8, 30);
    expect(banner.every((b) => b.shown.length >= 1)).toBe(true);
  });

  it("truncates long names gracefully", () => {
    const lines = wrapLines("Personal Knowledge Graph Synchronization Daemon", 14, 2);
    expect(lines.length).toBe(2);
    expect(lines.every((l) => l.length <= 14)).toBe(true);
    expect(lines[1]!.endsWith("…")).toBe(true);
  });

  it("share copy is short, has no hashtags and ends with the link", () => {
    for (const f of fixtures)
      for (const t of tones) {
        const text = kit.shareCopy[t](f.view);
        expect(text).not.toMatch(/#\w/);
        expect(text.length).toBeLessThanOrEqual(280);
        expect(text).toMatch(/https?:\/\/\S+$/);
      }
  });
});
