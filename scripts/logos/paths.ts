/** Same-origin path stored in tools.json `logo_url` (resolved against the basePath at render time). */
export function logoPath(toolId: string): string {
  return `logos/${toolId}.png`;
}
