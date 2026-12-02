import type { StackView } from "@/core/types";

export interface EvidenceItem {
  url: string;
  post_id?: string;
  posted_on: string;
  stance: string;
  note: string;
}

export interface EntryInfo {
  slot: string;
  slotLabel: string;
  confidence?: string;
  note?: string;
  carriedForward: boolean;
  lastConfirmed?: string;
  stale: boolean;
  /** Tool labels in this entry, from the view. */
  tools: string[];
  evidence: EvidenceItem[];
}

export interface ToolChip {
  label: string;
  /** Carried forward, last confirmed more than 12 months ago. */
  stale: boolean;
}

/** One snapshot, fully expanded on the server (serializable for client components). */
export interface SnapshotInfo {
  id: string;
  as_of: string;
  is_current: boolean;
  view: StackView;
  entries: EntryInfo[];
}

export interface PersonSummary {
  slug: string;
  display_name: string;
  handle?: string;
  /** Canonical X handle (avatar + x.com link). */
  x_handle?: string;
  avatar_url?: string;
  bio_note?: string;
  as_of: string;
  snapshot_count: number;
  tools: ToolChip[];
  slot_labels: string[];
}
