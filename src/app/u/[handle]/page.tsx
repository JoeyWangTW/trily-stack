import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { getPersonBySlug, getPersonStackDoc, listPersonSlugs } from "@/data";
import { Avatar } from "@/components/people/Avatar";
import { PersonStack } from "@/components/people/PersonStack";
import { correctionMailto, formatMonth } from "@/components/people/constants";
import { snapshotInfos } from "@/components/people/personData";
import { xProfileUrl } from "@/components/people/xAvatar";

export const dynamicParams = false;

export function generateStaticParams() {
  return listPersonSlugs().map((handle) => ({ handle }));
}

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const person = getPersonBySlug(handle);
  if (!person) return { title: handle };
  return {
    title: `${person.display_name}'s AI stack`,
    description: `${person.display_name}'s AI stack over time, compiled from public posts. Unofficial.`,
  };
}

export default async function PersonPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const person = getPersonBySlug(handle);
  const doc = getPersonStackDoc(handle);
  if (!person || !doc) notFound();
  const snapshots = snapshotInfos(doc);
  const current = snapshots.find((s) => s.is_current) ?? snapshots[0]!;
  const xHandle = current.view.owner.handle;

  return (
    <main>
      <p style={{ margin: "0 0 16px", fontSize: 14 }}>
        <Link href="/u/" className="muted">← All stacks</Link>
      </p>
      <header style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, marginBottom: 28 }}>
        <Avatar name={person.display_name} seed={person.slug} size={76} handle={xHandle} src={current.view.owner.avatar_url} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: "1 1 320px" }}>
          <h1 style={{ margin: 0, fontSize: 34 }}>{person.display_name}</h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", fontSize: 14 }}>
            {xHandle && (
              <a href={xProfileUrl(xHandle)} target="_blank" rel="noopener noreferrer" className="muted" style={{ fontWeight: 600 }}>{`@${xHandle}`}</a>
            )}
            {doc.stack.unofficial && (
              <span style={{ padding: "3px 10px", borderRadius: 999, background: "#fff4d6", color: "#6b4e00", fontSize: 12, fontWeight: 600 }}>
                Unofficial - compiled from public posts
              </span>
            )}
            <span className="muted">{`Updated ${formatMonth(current.as_of)}`}</span>
          </div>
          {person.bio_note && <p style={{ margin: 0, color: "#444" }}>{person.bio_note}</p>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
          <Link href="/build/" className="btn">{`${brand.ctaBuild} →`}</Link>
          <a href={correctionMailto(person.display_name, xHandle)} style={{ fontSize: 13 }} className="muted">Request correction/removal</a>
        </div>
      </header>

      <PersonStack slug={person.slug} snapshots={snapshots} defaultVariant={doc.stack.default_variant} defaultTone={doc.stack.default_tone} />

      <section style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16, marginTop: 48, padding: 24, borderRadius: 18, background: "#111", color: "#fff" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <strong style={{ fontSize: 22 }}>{`Your stack is probably weirder than ${person.display_name.split(" ")[0]}'s.`}</strong>
          <span style={{ opacity: 0.75 }}>Prove it in two minutes. No login.</span>
        </div>
        <Link href="/build/" className="btn" style={{ background: brand.colors.meme, color: "#111" }}>{brand.ctaBuild}</Link>
      </section>
    </main>
  );
}
