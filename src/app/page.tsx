// WP-D owns this file. Placeholder home.
import Link from "next/link";
import { brand } from "@/config/brand";
import { getPeople } from "@/data";

export default function Home() {
  const people = getPeople();
  return (
    <main style={{ textAlign: "center", paddingTop: 80 }}>
      <h1 style={{ fontSize: 56, margin: 0 }}>{brand.tagline}</h1>
      <p className="muted" style={{ fontSize: 20 }}>{brand.description}</p>
      <p style={{ marginTop: 32 }}>
        <Link className="btn" href="/build/">{brand.ctaBuild}</Link>
      </p>
      <h2 style={{ marginTop: 64, fontSize: 18 }} className="muted">See how others work</h2>
      <p>
        {people.map((p) => (
          <Link key={p.id} href={`/u/${p.slug}/`} className="btn secondary" style={{ margin: 4 }}>{p.display_name}</Link>
        ))}
      </p>
    </main>
  );
}
