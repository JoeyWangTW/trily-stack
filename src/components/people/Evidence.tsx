import { CONFIDENCE_LABEL, STANCE_LABEL, formatDate, isUsageStance } from "./constants";
import type { EntryInfo, EvidenceItem } from "./types";
import { xHandleFromPostUrl } from "./xAvatar";

export function EvidenceChip({ ev }: { ev: EvidenceItem }) {
  const usage = isUsageStance(ev.stance);
  const handle = xHandleFromPostUrl(ev.url);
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
      {handle && <span style={{ fontWeight: 600 }}>{`@${handle}`}</span>}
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

export function StaleTag() {
  return (
    <span
      title="Carried forward without new evidence for over 12 months"
      style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, padding: "2px 8px", borderRadius: 999, background: "#e9e9e4", color: "#5c5c57" }}
    >
      May be out of date
    </span>
  );
}

/** Per-entry evidence: slot, tools, confidence, carry-forward state and one chip per source post. */
export function EntryEvidence({ entry }: { entry: EntryInfo }) {
  const stale = entry.stale;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: "12px 14px",
        borderRadius: 12,
        background: stale ? "#f4f4f1" : "#fff",
        border: stale ? "1px dashed #c8c8c0" : "1px solid #ebebe5",
        color: stale ? "#6b6b66" : undefined,
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 10 }}>
        <strong style={{ fontSize: 15 }}>{entry.slotLabel}</strong>
        {stale && <StaleTag />}
        {entry.confidence && <ConfidenceBadge level={entry.confidence} />}
        {entry.carriedForward && entry.lastConfirmed && (
          <span style={{ fontSize: 12, color: "#777" }}>
            {`Carried forward · last confirmed ${formatDate(entry.lastConfirmed)}${stale ? " (over 12 months ago)" : ""}`}
          </span>
        )}
      </div>
      {entry.tools.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {entry.tools.map((t) => (
            <span
              key={t}
              style={{
                fontSize: 13,
                fontWeight: 600,
                padding: "2px 10px",
                borderRadius: 999,
                background: stale ? "transparent" : "#f1f0ea",
                border: stale ? "1px dashed #bdbdb6" : "1px solid transparent",
                color: stale ? "#8a8a84" : "#111",
              }}
            >
              {t}
            </span>
          ))}
        </div>
      )}
      {entry.note && <p style={{ margin: 0, fontSize: 14, color: stale ? "#777" : "#444" }}>{entry.note}</p>}
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6, opacity: stale ? 0.75 : 1 }}>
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
