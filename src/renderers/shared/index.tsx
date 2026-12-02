// Shared, Satori-compatible primitives for renderers.
// Rules: flexbox only, every div with >1 child sets display:flex, inline styles only, no grid, no external CSS.
import type { CSSProperties, ReactNode } from "react";
import { brand } from "@/config/brand";
import { assetUrl } from "@/components/brand/asset";
import { FORMAT_SIZE, type Format, type PartView, type StackView, type ToolView } from "@/core/types";

export function frameStyle(format: Format, extra: CSSProperties = {}): CSSProperties {
  const size = FORMAT_SIZE[format];
  return {
    display: "flex",
    flexDirection: "column",
    width: size.width,
    ...(size.height ? { height: size.height, overflow: "hidden" } : { minHeight: 600 }),
    boxSizing: "border-box",
    ...extra,
  };
}

const BADGE_COLORS = ["#5b5bd6", "#e5484d", "#12a594", "#f76b15", "#8e4ec6", "#0090ff", "#ad7f58", "#d6409f"];

export function badgeColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return BADGE_COLORS[h % BADGE_COLORS.length]!;
}

function LetterBadge({ seed, name, size, radius, hidden }: { seed: string; name: string; size: number; radius: number; hidden?: boolean }) {
  return (
    <div
      style={{
        display: hidden ? "none" : "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: radius,
        background: badgeColor(seed),
        color: "#fff",
        fontSize: Math.round(size * 0.5),
        fontWeight: 700,
      }}
    >
      {(name.trim()[0] ?? "?").toUpperCase()}
    </div>
  );
}

/** Same-origin logo URL for a tool (basePath-resolved), or null when it has none. */
export function logoSrc(tool?: ToolView): string | null {
  return tool?.logo_url ? assetUrl(tool.logo_url) : null;
}

/**
 * Tool logo, or a generated letter badge when logo_url is null. If the image fails to load in the browser,
 * it hides itself and reveals the letter badge (Satori ignores the handler and just draws the image).
 */
export function ToolBadge({ tool, name, size = 40, radius }: { tool?: ToolView; name: string; size?: number; radius?: number }) {
  const r = radius ?? Math.round(size / 4);
  const src = logoSrc(tool);
  if (!src) return <LetterBadge seed={tool?.id ?? name} name={name} size={size} radius={r} />;
  return (
    <div style={{ display: "flex", width: size, height: size, flexShrink: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        width={size}
        height={size}
        alt=""
        onError={(e) => {
          const img = e.currentTarget;
          img.style.display = "none";
          const fallback = img.nextElementSibling as HTMLElement | null;
          if (fallback) fallback.style.display = "flex";
        }}
        style={{ width: size, height: size, borderRadius: r, objectFit: "contain" }}
      />
      <LetterBadge seed={tool?.id ?? name} name={name} size={size} radius={r} hidden />
    </div>
  );
}

/** Small neutral badge for a non-tool item (memory method, free text): a dot in a soft rounded square. */
export function ItemBadge({ size = 20, radius, color = "#8a8a8a", background = "rgba(0,0,0,0.06)" }: { size?: number; radius?: number; color?: string; background?: string }) {
  const r = radius ?? Math.round(size / 4);
  const dot = Math.max(4, Math.round(size * 0.34));
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: size, height: size, flexShrink: 0, borderRadius: r, background, border: `1px solid ${color}` }}>
      <div style={{ display: "flex", width: dot, height: dot, borderRadius: dot / 2, background: color }} />
    </div>
  );
}

/** Logo for any stack item: the tool's logo / letter badge, or the neutral item badge for a method. */
export function ItemLogo({ part, size = 20, radius }: { part: PartView; size?: number; radius?: number }) {
  return part.tool ? <ToolBadge tool={part.tool} name={part.label} size={size} radius={radius} /> : <ItemBadge size={size} radius={radius} />;
}

export function PoweredBy({ color = "#666", size = 18 }: { color?: string; size?: number }) {
  return <div style={{ display: "flex", fontSize: size, color, letterSpacing: 0.5 }}>{brand.poweredBy}</div>;
}

export function Row({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ display: "flex", flexDirection: "row", alignItems: "center", ...style }}>{children}</div>;
}

export function Col({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ display: "flex", flexDirection: "column", ...style }}>{children}</div>;
}

export const ROLE_LABEL: Record<string, string> = {
  primary: "Primary",
  secondary: "Secondary",
  specific_tasks: "Specific tasks",
};

/** Tool parts of a view (no enum/text parts), deduped by label. */
export function toolParts(view: StackView): PartView[] {
  const seen = new Set<string>();
  const out: PartView[] = [];
  for (const s of view.slots)
    for (const r of s.rigs)
      for (const p of r.parts)
        if (p.tool && !seen.has(p.label)) {
          seen.add(p.label);
          out.push(p);
        }
  return out;
}

/** Facets that describe how something is used (client, runs on, mode, shared), not a thing in the stack. */
const ATTRIBUTE_FACETS = new Set(["client", "runs_on", "mode", "shared_across_agents"]);

/** True for a non-tool part that is itself an ingredient: a memory method ("Instruction files") or free-text item ("AirPods"). */
export function isMethodItem(p: PartView): boolean {
  return !p.tool && !ATTRIBUTE_FACETS.has(p.facet) && p.label.trim() !== "" && p.label.trim().toLowerCase() !== "none";
}

/**
 * Everything a stack is made of, deduped by label, in slot order: tools plus method/free-text items.
 * `stats.tool_count` only counts tools, so a memory slot with just "Instruction files" would read as empty.
 */
export function stackItems(view: StackView): PartView[] {
  const seen = new Set<string>();
  const out: PartView[] = [];
  for (const s of view.slots)
    for (const r of s.rigs)
      for (const p of r.parts)
        if ((p.tool || isMethodItem(p)) && !seen.has(p.label)) {
          seen.add(p.label);
          out.push(p);
        }
  return out;
}

/** Tools (by id, as in stats.tool_count) plus method/free-text items. */
export function itemCount(view: StackView): number {
  const methods = new Set<string>();
  for (const s of view.slots) for (const r of s.rigs) for (const p of r.parts) if (isMethodItem(p)) methods.add(p.label);
  return view.stats.tool_count + methods.size;
}

/** "1 item", "3 tools": the noun is "tool(s)" when every item is a tool. */
export function itemsLabel(view: StackView, nouns: [string, string] = ["item", "items"]): string {
  const n = itemCount(view);
  const allTools = n === view.stats.tool_count;
  const [one, many] = allTools ? ["tool", "tools"] : nouns;
  return `${n} ${n === 1 ? one : many}`;
}

/** Part flagged as possibly out of date (carried forward, last confirmed over 12 months ago). */
export function isStalePart(p: PartView): boolean {
  return p.stale === true;
}

/** Visual treatment for a stale part: greyed and faded. Spread into the item's style. */
export const STALE_STYLE: CSSProperties = { opacity: 0.45 };
export const STALE_NOTE = "may be out of date";

/** Public link for a stack. Anonymous stacks live in a share hash the view doesn't carry, so link to the builder. */
export function stackLink(view: StackView): string {
  return view.owner.kind === "person" ? `${brand.siteUrl}/u/${view.slug}/` : `${brand.siteUrl}/build/`;
}

export function ownerLine(view: StackView): string {
  const handle = view.owner.handle ? ` @${view.owner.handle}` : "";
  return `${view.owner.display_name}${handle}`;
}
