// TODO(contract gap): move to src/config/brand.ts (WP0) as brand.correctionEmail.
/** Placeholder inbox for correction/removal requests on unofficial profiles. */
export const CORRECTION_EMAIL = "corrections@example.com";

export function correctionMailto(displayName: string, handle?: string): string {
  const who = handle ? `${displayName} (@${handle})` : displayName;
  const subject = `Correction/removal request: ${who}`;
  const body = `Profile: ${who}\nWhat should change (or should it be removed)?\n\nIf you are this person, tell us how we can verify it.`;
  return `mailto:${CORRECTION_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const STANCE_LABEL: Record<string, string> = {
  first_person: "Says they use it",
  demo: "Shown in a demo",
  advice: "Recommends it",
  company_product: "Own product, not a usage claim",
  praise: "Praise, not a usage claim",
};

/** company_product / praise are not usage: rendered dashed and muted. */
export function isUsageStance(stance: string): boolean {
  return stance === "first_person" || stance === "demo" || stance === "advice";
}

export const CONFIDENCE_LABEL: Record<string, string> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

export function formatMonth(iso: string): string {
  const [y, m] = iso.split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[Number(m) - 1] ?? m} ${y}`;
}

export function formatDate(iso: string): string {
  const d = Number(iso.slice(8, 10));
  return `${formatMonth(iso).split(" ")[0]} ${d}, ${iso.slice(0, 4)}`;
}
