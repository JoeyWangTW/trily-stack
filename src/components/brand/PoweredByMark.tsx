import { brand } from "@/config/brand";

/** Web "powered by" mark. Image renderers use renderers/shared PoweredBy instead. */
export function PoweredByMark() {
  return <span style={{ letterSpacing: 0.5 }}>{brand.poweredBy}</span>;
}
