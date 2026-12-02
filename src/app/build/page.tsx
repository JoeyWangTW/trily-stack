// WP-B owns this route. Placeholder builder.
import Link from "next/link";
import { brand } from "@/config/brand";
import { encodeStackDoc, SHARE_PARAM } from "@/data";
import { fixtures } from "@fixtures/index";

export const metadata = { title: brand.ctaBuild };

export default function BuildPage() {
  const sample = fixtures.find((f) => f.id === "short")!.doc;
  return (
    <main>
      <h1>{brand.ctaBuild}</h1>
      <p className="muted">The builder is coming soon. Meanwhile, open a sample shared stack:</p>
      <Link className="btn" href={`/s/#${SHARE_PARAM}=${encodeStackDoc(sample)}`}>Open sample stack</Link>
    </main>
  );
}
