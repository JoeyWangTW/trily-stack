import Link from "next/link";
import { Avatar } from "./Avatar";
import { xProfileUrl } from "./xAvatar";
import { formatMonth } from "./constants";
import type { PersonSummary } from "./types";

const MAX_TOOLS = 6;

const chip = (stale: boolean) => ({
  fontSize: 12,
  padding: "3px 9px",
  borderRadius: 999,
  background: stale ? "transparent" : "#f1f0ea",
  border: stale ? "1px dashed #c8c8c0" : "1px solid transparent",
  color: stale ? "#8a8a84" : "#111",
});

/** Whole card links to the profile (stretched link); the @handle links to x.com on top of it. */
export function PersonCard({ person }: { person: PersonSummary }) {
  const extra = person.tools.length - MAX_TOOLS;
  const handle = person.x_handle ?? person.handle;
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: 18,
        borderRadius: 16,
        background: "#fff",
        border: "1px solid #e6e6e0",
        color: "#111",
        boxShadow: "0 1px 2px rgba(0,0,0,.04)",
        minHeight: 210,
      }}
    >
      <Link
        href={`/u/${person.slug}/`}
        aria-label={`${person.display_name}'s AI stack`}
        style={{ position: "absolute", inset: 0, borderRadius: 16, zIndex: 0 }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 12, pointerEvents: "none" }}>
        <Avatar name={person.display_name} seed={person.slug} size={48} handle={handle} src={person.avatar_url} />
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <strong style={{ fontSize: 17 }}>{person.display_name}</strong>
          {handle && (
            <a
              href={xProfileUrl(handle)}
              target="_blank"
              rel="noopener noreferrer"
              style={{ position: "relative", zIndex: 1, pointerEvents: "auto", alignSelf: "flex-start", color: "#666", fontSize: 14, textDecoration: "none" }}
            >{`@${handle}`}</a>
          )}
        </div>
      </div>
      {person.bio_note && <p style={{ margin: 0, color: "#444", fontSize: 14, lineHeight: 1.4, pointerEvents: "none" }}>{person.bio_note}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, pointerEvents: "none" }}>
        {person.tools.slice(0, MAX_TOOLS).map((t) => (
          <span key={t.label} style={chip(t.stale)} title={t.stale ? "May be out of date: last confirmed over 12 months ago" : undefined}>
            {t.label}
          </span>
        ))}
        {extra > 0 && <span style={{ fontSize: 12, padding: "3px 9px", color: "#666" }}>{`+${extra}`}</span>}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto", fontSize: 12, color: "#777", pointerEvents: "none" }}>
        <span>{`As of ${formatMonth(person.as_of)}`}</span>
        <span>{person.snapshot_count > 1 ? `${person.snapshot_count} snapshots` : "1 snapshot"}</span>
      </div>
    </div>
  );
}

export function PeopleGrid({ people }: { people: PersonSummary[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
      {people.map((p) => (
        <div key={p.slug} style={{ display: "flex", flex: "1 1 280px", maxWidth: 420 }}>
          <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
            <PersonCard person={p} />
          </div>
        </div>
      ))}
    </div>
  );
}
