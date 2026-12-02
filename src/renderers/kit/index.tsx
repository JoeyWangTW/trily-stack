// WP-C3: the "kit" renderer. A plastic model kit runner: one runner per slot, every tool a numbered part.
// taste and meme are separate designs (taste.tsx, meme.tsx) built from the same Satori-safe parts (parts.tsx).
import type { Renderer, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { stackLink } from "../shared";
import { GRADES, buildRunners, gradeIndex, truncate, verDate } from "./model";
import { KitTaste } from "./taste";
import { KitMeme, MEME_GRADES } from "./meme";

function whose(view: StackView): string {
  return view.owner.kind === "person" ? `${truncate(view.owner.display_name, 40)}'s AI stack` : "My AI stack";
}

function tasteCopy(view: StackView): string {
  const runners = buildRunners(view);
  const g = GRADES[gradeIndex(view, runners)];
  const parts = runners.flatMap((r) => r.parts);
  const named = parts.slice(0, 4).map((p) => truncate(p.version ? `${p.name} ${p.version}` : p.name, 28));
  const more = parts.length > named.length ? ` and ${parts.length - named.length} more parts` : "";
  return `${whose(view)} as a ${g.name} (${g.code}) model kit, Ver. ${verDate(view.as_of)}: ${named.join(", ")}${more}. ${brand.poweredBy}\n${stackLink(view)}`;
}

function memeCopy(view: StackView): string {
  const runners = buildRunners(view);
  const g = MEME_GRADES[gradeIndex(view, runners)];
  const n = runners.reduce((a, r) => a + r.parts.length, 0);
  return `${whose(view)}, now a ${n}-part ${g.code} (${g.name}) model kit. Some assembly required. Batteries (tokens) not included. ${brand.poweredBy}\n${stackLink(view)}`;
}

export const kit: Renderer = {
  id: "kit",
  name: "Kit",
  formats: ["page", "og", "banner"],
  components: { taste: KitTaste, meme: KitMeme },
  shareCopy: { taste: tasteCopy, meme: memeCopy },
};
