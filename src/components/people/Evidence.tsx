import { CONFIDENCE_LABEL, STANCE_LABEL, formatDate, isUsageStance } from "./constants";
import type { EntryInfo, EvidenceItem } from "./types";

export function EvidenceChip({ ev }: { ev: EvidenceItem }) {
  const usage = isUsageStance(ev.stance);
  return (
    <a
      href={ev.url}
      target="_blank"
      rel="noreferrer noopener"
      title={ev.note}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px",
        borderRadius: 999,
        fontSize: 12,
        textDecoration: "none",
        color: usage ? "#111" : "#777",
        background: usage ? "#eef0ff" : "transparent",
        border: usage ? "1px solid #d4d8ff" : "1px dashed #bbb",
      }}
    >
      <span style={{ fontWeight: 700 }}>𝕏</span>
      <span>{formatDate(ev.posted_on)}</span>
      <span style={{ opacity: 0.6 }}>·</span>
      <span style={{ fontStyle: usage ? "normal" : "italic" }}>{STANCE_LABEL[ev.stance] ?? ev.stance}</span>
    </a>
  );
}

function ConfidenceBadge({ level }: { level: string }) {
  const color = level === "high" ? "#137a3a" : level === "medium" ? "#9a6a00" : "#a33";
  return (
    <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color }}>
      {CONFIDENCE_LABEL[level] ?? level}
    </span>
  );
}

/** Per-entry evidence: slot, confidence, carry-forward state and one chip per source post. */
export function EntryEvidence({ entry }: { entry: EntryInfo }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: "12px 14px",
        borderRadius: 12,
        background: "#fff",
        border: "1px solid #ebebe5",
        opacity: entry.stale ? 0.5 : 1,
        filter: entry.stale ? "grayscale(1)" : undefined,
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 10 }}>
        <strong style={{ fontSize: 15 }}>{entry.slotLabel}</strong>
        {entry.confidence && <ConfidenceBadge level={entry.confidence} />}
        {entry.carriedForward && entry.lastConfirmed && (
          <span style={{ fontSize: 12, color: "#777" }}>
            {`Carried forward · last confirmed ${formatDate(entry.lastConfirmed)}${entry.stale ? " · over 12 months old" : ""}`}
          </span>
        )}
      </div>
      {entry.note && <p style={{ margin: 0, fontSize: 14, color: "#444" }}>{entry.note}</p>}
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        {entry.evidence.map((ev) => (
          <li key={ev.url} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <EvidenceChip ev={ev} />
            <span style={{ fontSize: 13, color: isUsageStance(ev.stance) ? "#333" : "#888" }}>{ev.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
