// WP-C2: "AI Facts" label renderer. Taste and meme are separate designs (taste.tsx, meme.tsx); derivations live in model.ts.
import type { Renderer, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { stackLink } from "../shared";
import { LabelTaste } from "./taste";
import { LabelMeme } from "./meme";
import { clip, containsTools, isCompiled, toolsByWeight, warnings } from "./model";

function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function topTools(view: StackView, n: number): string {
  return list(
    toolsByWeight(view)
      .slice(0, n)
      .map((t) => clip(t.part.label, 28)),
  );
}

function tasteCopy(view: StackView): string {
  const tools = topTools(view, 3) || "nothing declared yet";
  const head = isCompiled(view)
    ? `AI Facts for ${view.owner.display_name}, compiled from public posts: ${tools}.`
    : `My AI Facts: ${tools}. Serving size: 1 builder.`;
  return `${head} ${brand.poweredBy}\n${stackLink(view)}`;
}

function memeCopy(view: StackView): string {
  const c = list(containsTools(view, 3).shown.map((p) => clip(p.label, 28)));
  const fine = warnings(view, 4).find((w) => !w.startsWith("Contains")) ?? "";
  const head = isCompiled(view)
    ? `Read the label: ${view.owner.display_name}'s AI stack (compiled from public posts) contains ${c}.`
    : `Read the label before use. My AI stack contains ${c}. ${fine}`.trim();
  return `${head} ${brand.poweredBy}\n${stackLink(view)}`;
}

export const label: Renderer = {
  id: "label",
  name: "Label",
  formats: ["page", "og", "banner"],
  components: { taste: LabelTaste, meme: LabelMeme },
  shareCopy: { taste: tasteCopy, meme: memeCopy },
};
