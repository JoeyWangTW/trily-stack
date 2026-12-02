import { describe, expect, it } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { fixtures } from "@fixtures/index";
import { renderers } from "@/renderers";
import { brand } from "@/config/brand";
import type { Format, Tone } from "@/core/types";

// Expand function components and check Satori rules on every host <div>.
function walk(node: ReactNode, visit: (el: ReactElement<{ style?: Record<string, unknown>; children?: ReactNode; className?: string }>) => void): void {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, visit));
  if (!isValidElement(node)) return;
  const el = node as ReactElement<{ children?: ReactNode }>;
  if (typeof el.type === "function") return walk((el.type as (p: unknown) => ReactNode)(el.props), visit);
  visit(el as never);
  walk(el.props.children, visit);
}

const tones: Tone[] = ["taste", "meme"];

describe.each(Object.values(renderers))("renderer $id", (r) => {
  it.each(fixtures.flatMap((f) => tones.flatMap((t) => r.formats.map((fmt) => [f.id, t, fmt] as [string, Tone, Format]))))(
    "%s / %s / %s is Satori-safe",
    (fid, tone, format) => {
      const view = fixtures.find((f) => f.id === fid)!.view;
      walk(r.components[tone]({ view, format }), (el) => {
        expect(el.props.className, "no className").toBeUndefined();
        const style = el.props.style ?? {};
        expect(style.display, "no grid").not.toBe("grid");
        if (el.type === "div") {
          const kids = ([] as ReactNode[]).concat(el.props.children ?? []).filter((c) => c !== null && c !== undefined && c !== false);
          if (kids.length > 1 || kids.some((k) => isValidElement(k))) expect(style.display, `multi-child div needs display:flex`).toBe("flex");
        }
      });
    },
  );
  it("taste and meme are separate components", () => {
    expect(r.components.taste).not.toBe(r.components.meme);
  });
  it("share copy ends with a link and mentions the brand", () => {
    for (const t of tones) {
      const text = r.shareCopy[t](fixtures[0]!.view);
      expect(text).toMatch(/https?:\/\/\S+$/);
      expect(text).toContain(brand.poweredBy);
    }
  });
});
