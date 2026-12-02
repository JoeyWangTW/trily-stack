import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fixtures } from "@fixtures/index";
import { brand } from "@/config/brand";
import type { Format, StackView, Tone } from "@/core/types";
import { layers } from "./index";
import { MAX_PARTS, allotRigs, buildGhost, buildLayers, fitRow, fitText, truncate } from "./model";
import { memeStickers } from "./meme";

const tones: Tone[] = ["taste", "meme"];
const formats: Format[] = ["page", "og", "banner"];

const full = fixtures.find((f) => f.id === "full")!.view;
/** Full fixture with history, so the ghost layer renders too. */
const withHistory: StackView = {
  ...full,
  changes_since_previous: { from: "2025-08-24", added: [], removed: ["Windsurf", "Superwhisper"], replaced: [{ from: "GPT 5 Pro", to: "GPT 5.5" }] },
};
const cases = [...fixtures.map((f) => [f.id, f.view] as const), ["full+history", withHistory] as const];

describe("layers renderer", () => {
  it("lists all three formats", () => {
    expect(layers.formats).toEqual(formats);
  });

  it.each(cases.flatMap(([id, view]) => tones.flatMap((t) => formats.map((f) => [id, t, f, view] as const))))(
    "%s / %s / %s renders with the powered-by mark",
    (_id, tone, format, view) => {
      const html = renderToStaticMarkup(createElement(layers.components[tone], { view, format }));
      expect(html.length).toBeGreaterThan(200);
      expect(html).toContain(brand.poweredBy);
      expect(html).toContain(view.as_of);
    },
  );

  it("renders the ghost layer only when something was removed", () => {
    for (const t of tones) {
      expect(renderToStaticMarkup(createElement(layers.components[t], { view: withHistory, format: "page" }))).toContain("GPT 5 Pro");
      expect(renderToStaticMarkup(createElement(layers.components[t], { view: full, format: "page" }))).not.toContain("since");
    }
  });

  it("share copy is short, has no hashtags and ends with a link", () => {
    for (const [, view] of cases)
      for (const t of tones) {
        const text = layers.shareCopy[t](view);
        expect(text).not.toContain("#");
        expect(text.length).toBeLessThanOrEqual(280);
        expect(text).toMatch(/\nhttps?:\/\/\S+$/);
      }
  });
});

describe("layers model", () => {
  it("stacks foundations at the bottom and the interface on top", () => {
    expect(buildLayers(full).map((l) => l.key)).toEqual(["dictation", "coding_agent", "personal_agent", "memory"]);
    expect(buildLayers(full).at(-1)!.level).toBe(1);
  });

  it("drops empty slots", () => {
    const v: StackView = { ...full, slots: [...full.slots, { key: "x", label: "X", order: 9, rigs: [{ role: "primary", parts: [] }] }] };
    expect(buildLayers(v).map((l) => l.key)).not.toContain("x");
  });

  it("collapses to +N after MAX_PARTS", () => {
    const coding = buildLayers(full).find((l) => l.key === "coding_agent")!;
    const fits = allotRigs(coding.rigs);
    expect(fits.reduce((s, f) => s + f.shown.length, 0)).toBeLessThanOrEqual(MAX_PARTS);
    expect(fits.every((f) => f.shown.length > 0)).toBe(true);
    const row = fitRow(coding.chips, 10_000, { font: 16, badge: 20, gap: 10, maxChars: 20 });
    expect(row.shown.length).toBe(MAX_PARTS);
    expect(row.hidden).toBe(coding.chips.length - MAX_PARTS);
  });

  it("truncates long names gracefully", () => {
    expect(truncate("Internal Monorepo Refactoring Orchestrator", 20)).toMatch(/…$/);
    expect(truncate("Internal Monorepo Refactoring Orchestrator", 20).length).toBeLessThanOrEqual(20);
    expect(truncate("Codex", 20)).toBe("Codex");
    const t = fitText("Maximilian Alexander von Hohenzollern-Sigmaringen", 300, 60, 24);
    expect(t.size).toBe(24);
    expect(t.text.endsWith("…")).toBe(true);
  });

  it("ghost combines removed and replaced-from tools", () => {
    expect(buildGhost(withHistory)!.names).toEqual(["Windsurf", "Superwhisper", "GPT 5 Pro"]);
    expect(buildGhost(full)).toBeNull();
  });

  it("meme stickers get more absurd as the stack grows", () => {
    const small = memeStickers({ ...full, slots: full.slots.slice(0, 0), stats: { filled_slots: 1, tool_count: 2 } }, 3);
    const big = memeStickers(full, 3);
    expect(small).toEqual(["Tokens burned: some", "Room for more blocks: plenty"]);
    expect(big.filter((s) => s.startsWith("Tokens burned")).length).toBeLessThanOrEqual(1);
    expect(big.some((s) => s.includes("Touching grass") || s.includes("vibes"))).toBe(true);
  });
});
