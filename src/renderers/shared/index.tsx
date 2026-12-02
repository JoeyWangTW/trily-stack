// Shared, Satori-compatible primitives for renderers.
// Rules: flexbox only, every div with >1 child sets display:flex, inline styles only, no grid, no external CSS.
import type { CSSProperties, ReactNode } from "react";
import { brand } from "@/config/brand";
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

/** Tool logo, or a generated letter badge when logo_url is null. */
export function ToolBadge({ tool, name, size = 40, radius }: { tool?: ToolView; name: string; size?: number; radius?: number }) {
  const r = radius ?? Math.round(size / 4);
  if (tool?.logo_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={tool.logo_url} width={size} height={size} alt="" style={{ width: size, height: size, borderRadius: r }} />;
  }
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: r,
        background: badgeColor(tool?.id ?? name),
        color: "#fff",
        fontSize: Math.round(size * 0.5),
        fontWeight: 700,
      }}
    >
      {(name.trim()[0] ?? "?").toUpperCase()}
    </div>
  );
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

/** Public link for a stack. Anonymous stacks live in a share hash the view doesn't carry, so link to the builder. */
export function stackLink(view: StackView): string {
  return view.owner.kind === "person" ? `${brand.siteUrl}/u/${view.slug}/` : `${brand.siteUrl}/build/`;
}

export function ownerLine(view: StackView): string {
  const handle = view.owner.handle ? ` @${view.owner.handle}` : "";
  return `${view.owner.display_name}${handle}`;
}
