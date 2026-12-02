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
  evidence: EvidenceItem[];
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
  bio_note?: string;
  as_of: string;
  snapshot_count: number;
  tools: string[];
  slot_labels: string[];
}
