// "My stacks": a list of anonymous stacks in localStorage. WP0's src/data/share.ts only keeps a
// single stack (trily.stack.v1); we keep the list here and also mirror the latest save there.
import { StackDocSchema, type StackDoc } from "@/core";
import { clearLocalStack, loadLocalStack, saveLocalStack } from "@/data";

const LIST_KEY = "trily.stacks.v1";

/** Free-text tool the user added via "Other". The StackDoc only carries the name (custom_name). */
export interface PendingTool {
  name: string;
  url?: string;
}

export interface LocalStack {
  id: string;
  doc: StackDoc;
  updated_at: string;
  /** Pending custom tools (name + URL), kept locally until curated. */
  pending_tools: PendingTool[];
}

function readRaw(): LocalStack[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LIST_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((x: Partial<LocalStack>) => {
      const doc = StackDocSchema.safeParse(x?.doc);
      if (!doc.success || typeof x.id !== "string") return [];
      return [{ id: x.id, doc: doc.data, updated_at: String(x.updated_at ?? ""), pending_tools: Array.isArray(x.pending_tools) ? x.pending_tools : [] }];
    });
  } catch {
    return [];
  }
}

export function listLocalStacks(): LocalStack[] {
  const list = readRaw();
  // One-time import of WP0's single-slot store.
  const legacy = loadLocalStack();
  if (legacy && !list.some((s) => s.id === legacy.stack.id))
    list.push({ id: legacy.stack.id, doc: legacy, updated_at: "", pending_tools: [] });
  return list.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export function getLocalStack(id: string): LocalStack | undefined {
  return listLocalStacks().find((s) => s.id === id);
}

export function upsertLocalStack(doc: StackDoc, pending_tools: PendingTool[]): LocalStack {
  const entry: LocalStack = { id: doc.stack.id, doc: StackDocSchema.parse(doc), updated_at: new Date().toISOString(), pending_tools };
  const list = listLocalStacks().filter((s) => s.id !== entry.id);
  window.localStorage.setItem(LIST_KEY, JSON.stringify([entry, ...list]));
  saveLocalStack(entry.doc);
  return entry;
}

export function deleteLocalStack(id: string): void {
  const list = listLocalStacks().filter((s) => s.id !== id);
  window.localStorage.setItem(LIST_KEY, JSON.stringify(list));
  const legacy = loadLocalStack();
  if (legacy?.stack.id === id) {
    if (list[0]) saveLocalStack(list[0].doc);
    else clearLocalStack();
  }
}

/** Share URL for the current deployment (works in dev and on Pages). */
export function siteOrigin(): string {
  return `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}`;
}
