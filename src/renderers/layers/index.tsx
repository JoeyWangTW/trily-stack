// WP-C1: the "layers" renderer. A physical stack: foundations at the bottom, the interface on top.
// taste and meme are two separate designs. Both stay Satori-compatible.
import type { Renderer, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { itemCount, stackLink } from "../shared";
import { LayersMeme, memeHeadline } from "./meme";
import { LayersTaste } from "./taste";
import { buildLayers, headline, possessive, truncate } from "./model";

function whose(v: StackView): string {
  return v.owner.kind === "person" ? possessive(v.owner.display_name) : "My";
}

function tasteCopy(v: StackView): string {
  const layers = buildLayers(v).slice().reverse(); // bottom up
  const picks = layers.map(headline).filter((x): x is string => !!x).map((x) => truncate(x, 28));
  const count = `${layers.length} ${layers.length === 1 ? "layer" : "layers"}`;
  const body = picks.length > 1 ? `bottom to top: ${picks.join(", ")}` : (picks[0] ?? "just getting started");
  return `${whose(v)} AI stack in ${count}, ${body}. As of ${v.as_of}. ${brand.poweredBy}\n${stackLink(v)}`;
}

function memeCopy(v: StackView): string {
  const n = itemCount(v);
  const layers = buildLayers(v).length;
  const noun = n === v.stats.tool_count ? ["tool", "tools"] : ["item", "items"];
  const tools = `${n} ${n === 1 ? noun[0] : noun[1]}`;
  const tail =
    n <= 2 ? "Minimalist. Suspiciously." :
    n <= 10 ? `${memeHeadline(v)}. Sleep: optional.` :
    `${memeHeadline(v)}. Please do not remove any block.`;
  return `${whose(v)} AI stack: ${tools}, ${layers} ${layers === 1 ? "layer" : "layers"} tall. ${tail} ${brand.poweredBy}\n${stackLink(v)}`;
}

export const layers: Renderer = {
  id: "layers",
  name: "Layers",
  formats: ["page", "og", "banner"],
  components: { taste: LayersTaste, meme: LayersMeme },
  shareCopy: { taste: tasteCopy, meme: memeCopy },
};
