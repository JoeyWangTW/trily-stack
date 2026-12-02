// FROZEN CONTRACTS (WP0). Every other work package builds against these.
// Change only via a coordinated PR that updates all consumers.
import type { JSX } from "react";

export type Tone = "taste" | "meme";
export type Format = "page" | "og" | "banner"; // og 1200x630, banner 1500x500
export type VariantId = "layers" | "label" | "kit";

export interface ToolView {
  id: string;
  name: string;
  logo_url: string | null;
  kind: string;
  trend: "rising" | "steady" | "declining" | null;
}

export interface PartView {
  facet: string;
  label: string; // e.g. "Claude Opus 5.5"
  tool?: ToolView;
  /** Carried forward and last confirmed >12 months before the snapshot's as_of (render greyed out). */
  stale?: boolean;
}

export interface RigView {
  role: "primary" | "secondary" | "specific_tasks";
  weight_pct?: number;
  parts: PartView[];
  cost_monthly_usd?: number;
}

export interface SlotView {
  key: string;
  label: string;
  order: number;
  rigs: RigView[];
}

/** The ONLY renderer input: expanded, serializable, no data deps. */
export interface StackView {
  slug: string;
  title: string;
  owner: {
    kind: "person" | "anon";
    display_name: string;
    handle?: string;
    avatar_url?: string;
    unofficial: boolean;
  };
  as_of: string;
  slots: SlotView[]; // ordered, empty slots omitted
  stats: { filled_slots: number; tool_count: number; cost_monthly_usd?: number };
  changes_since_previous?: {
    from: string;
    added: string[];
    removed: string[];
    replaced: { from: string; to: string }[];
  };
  rev: string; // content hash
}

export interface RendererProps {
  view: StackView;
  format: Format;
}

export interface Renderer {
  id: VariantId;
  name: string;
  formats: Format[];
  /** taste and meme are separate designs, not a tone toggle. */
  components: Record<Tone, (props: RendererProps) => JSX.Element>;
  /** English X post text, ends with link; mentions powered by Trily. */
  shareCopy: Record<Tone, (view: StackView) => string>;
}

export type RoleId = RigView["role"];
export type Trend = ToolView["trend"];

/** Pixel sizes per format. `page` has a fixed width and content-driven height. */
export const FORMAT_SIZE: Record<Format, { width: number; height: number | null }> = {
  page: { width: 1080, height: null },
  og: { width: 1200, height: 630 },
  banner: { width: 1500, height: 500 },
};
