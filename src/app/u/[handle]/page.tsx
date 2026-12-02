// WP-D owns this route. Placeholder celebrity page.
import { notFound } from "next/navigation";
import { getPersonBySlug, getPersonStackDoc, listPersonSlugs, viewOf } from "@/data";
import { renderers } from "@/renderers";
import { ScaledPreview } from "@/components/render/ScaledPreview";

export const dynamicParams = false;

export function generateStaticParams() {
  return listPersonSlugs().map((handle) => ({ handle }));
}

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return { title: getPersonBySlug(handle)?.display_name ?? handle };
}

export default async function PersonPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const doc = getPersonStackDoc(handle);
  if (!doc) notFound();
  const view = viewOf(doc);
  const Comp = renderers[doc.stack.default_variant].components[doc.stack.default_tone];
  const history = [...doc.snapshots].sort((a, b) => b.as_of.localeCompare(a.as_of));
  return (
    <main>
      {doc.stack.unofficial && <p className="muted">Unofficial: curated from public posts, not by the person.</p>}
      <ScaledPreview width={1080} maxWidth={900}>
        <Comp view={view} format="page" />
      </ScaledPreview>
      <h2>History</h2>
      <ul>
        {history.map((s) => (
          <li key={s.id}>
            <strong>{s.as_of}</strong>
            <ul>
              {s.entries.flatMap((e) => (e.evidence ?? []).map((ev) => (
                <li key={`${e.slot}-${ev.url}`}>
                  {`${e.slot} · ${ev.note} · `}
                  <a href={ev.url} target="_blank" rel="noreferrer">source</a>
                </li>
              )))}
            </ul>
          </li>
        ))}
      </ul>
    </main>
  );
}
