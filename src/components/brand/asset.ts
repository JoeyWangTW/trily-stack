/** basePath the site is served under ("/trily-stack" on GitHub Pages and in `pnpm dev`). */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/trily-stack";

/**
 * Resolve a same-origin asset path from data (e.g. tools.json `logo_url: "logos/cursor.png"`) against the basePath.
 * Absolute (http/https), data: and already-rooted URLs pass through unchanged.
 */
export function assetUrl(path: string): string {
  if (/^(https?:|data:|blob:|\/)/i.test(path)) return path;
  return `${basePath}/${path.replace(/^\.?\//, "")}`;
}
