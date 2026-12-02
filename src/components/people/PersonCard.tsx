import Link from "next/link";
import { Avatar } from "./Avatar";
import { formatMonth } from "./constants";
import type { PersonSummary } from "./types";

const MAX_TOOLS = 6;

export function PersonCard({ person }: { person: PersonSummary }) {
  const extra = person.tools.length - MAX_TOOLS;
  return (
    <Link
      href={`/u/${person.slug}/`}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: 18,
        borderRadius: 16,
        background: "#fff",
        border: "1px solid #e6e6e0",
        textDecoration: "none",
        color: "#111",
        boxShadow: "0 1px 2px rgba(0,0,0,.04)",
        minHeight: 210,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Avatar name={person.display_name} seed={person.slug} size={48} />
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <strong style={{ fontSize: 17 }}>{person.display_name}</strong>
          {person.handle && <span style={{ color: "#666", fontSize: 14 }}>{`@${person.handle}`}</span>}
        </div>
      </div>
      {person.bio_note && <p style={{ margin: 0, color: "#444", fontSize: 14, lineHeight: 1.4 }}>{person.bio_note}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {person.tools.slice(0, MAX_TOOLS).map((t) => (
          <span key={t} style={{ fontSize: 12, padding: "3px 9px", borderRadius: 999, background: "#f1f0ea" }}>{t}</span>
        ))}
        {extra > 0 && <span style={{ fontSize: 12, padding: "3px 9px", color: "#666" }}>{`+${extra}`}</span>}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto", fontSize: 12, color: "#777" }}>
        <span>{`As of ${formatMonth(person.as_of)}`}</span>
        <span>{person.snapshot_count > 1 ? `${person.snapshot_count} snapshots` : "1 snapshot"}</span>
      </div>
    </Link>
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
