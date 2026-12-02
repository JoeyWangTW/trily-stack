// X-handle helpers shared by people pages and the builder (pure, no React).
// Avatars are hotlinked by URL only (never rehosted): unavatar.io resolves an X handle
// to the current profile picture, needs no key and sends CORS headers.
// `fallback=false` makes unknown handles 404 so <Avatar> can fall back to initials.

const X_HANDLE = /^[A-Za-z0-9_]{1,15}$/;

/** "@AlexFinn", "x.com/AlexFinn" or "AlexFinn" -> "AlexFinn"; undefined if not a valid handle. */
export function normalizeXHandle(input: string | null | undefined): string | undefined {
  const h = (input ?? "")
    .trim()
    .replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  return X_HANDLE.test(h) ? h : undefined;
}

export function xAvatarUrl(handle: string): string {
  return `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`;
}

export function xProfileUrl(handle: string): string {
  return `https://x.com/${encodeURIComponent(handle)}`;
}

/** Handle from an x.com post URL (https://x.com/<handle>/status/<id>). */
export function xHandleFromPostUrl(url: string): string | undefined {
  const m = /^https:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\//.exec(url);
  return m?.[1];
}
