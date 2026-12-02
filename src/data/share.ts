// Anonymous stacks: carried in the share URL hash (/s/#d=<lz-string>) and kept in localStorage.
import LZString from "lz-string";
import { StackDocSchema, type StackDoc } from "@/core";
import { brand } from "@/config/brand";

export const SHARE_PARAM = "d";
const LOCAL_KEY = "trily.stack.v1";

export function encodeStackDoc(doc: StackDoc): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify(doc));
}

/** Returns null for missing/corrupt/invalid payloads. */
export function decodeStackDoc(encoded: string): StackDoc | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const parsed = StackDocSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Parse `#d=...` (or `d=...`) from a location hash. */
export function decodeShareHash(hash: string): StackDoc | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const d = params.get(SHARE_PARAM);
  return d ? decodeStackDoc(d) : null;
}

export function shareUrl(doc: StackDoc, origin: string = brand.siteUrl): string {
  return `${origin}/s/#${SHARE_PARAM}=${encodeStackDoc(doc)}`;
}

export function loadLocalStack(): StackDoc | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(LOCAL_KEY);
  if (!raw) return null;
  try {
    const parsed = StackDocSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveLocalStack(doc: StackDoc): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(StackDocSchema.parse(doc)));
}

export function clearLocalStack(): void {
  if (typeof window !== "undefined") window.localStorage.removeItem(LOCAL_KEY);
}
