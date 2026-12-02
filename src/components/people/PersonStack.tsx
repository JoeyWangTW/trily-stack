"use client";
import { useState } from "react";
import { FORMAT_SIZE, type Tone, type VariantId } from "@/core/types";
import { rendererList, renderers } from "@/renderers";
import { ScaledPreview } from "@/components/render/ScaledPreview";
import { downloadPng } from "@/components/render/exportPng";
import { DiffView } from "./DiffView";
import { EntryEvidence, StaleTag } from "./Evidence";
import { formatDate, formatMonth } from "./constants";
import type { SnapshotInfo } from "./types";

const TONES: { id: Tone; label: string }[] = [
  { id: "taste", label: "Taste" },
  { id: "meme", label: "Meme" },
];
const PREVIEW_WIDTH = 760;

interface Props {
  slug: string;
  snapshots: SnapshotInfo[]; // newest first
  defaultVariant: VariantId;
  defaultTone: Tone;
}

/** Current stack (or any past snapshot) via the renderer registry, plus evidence and timeline. */
export function PersonStack({ slug, snapshots, defaultVariant, defaultTone }: Props) {
  const current = snapshots.find((s) => s.is_current) ?? snapshots[0]!;
  const [snapId, setSnapId] = useState(current.id);
  const [variant, setVariant] = useState<VariantId>(defaultVariant);
  const [tone, setTone] = useState<Tone>(defaultTone);
  const snap = snapshots.find((s) => s.id === snapId) ?? current;
  const renderer = renderers[variant];
  const Comp = renderer.components[tone];
  const size = FORMAT_SIZE.page;
  const staleEntries = snap.entries.filter((e) => e.stale && e.tools.length > 0);

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 32, alignItems: "flex-start" }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 14, flex: `1 1 ${PREVIEW_WIDTH}px`, maxWidth: PREVIEW_WIDTH, minWidth: 0 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span className="muted" style={{ fontSize: 14 }}>Style</span>
          {rendererList.map((r) => (
            <button key={r.id} className="btn secondary small" aria-pressed={variant === r.id} onClick={() => setVariant(r.id)}>{r.name}</button>
          ))}
          <span className="muted" style={{ fontSize: 14, marginLeft: 12 }}>Vibe</span>
          {TONES.map((t) => (
            <button key={t.id} className="btn secondary small" aria-pressed={tone === t.id} onClick={() => setTone(t.id)}>{t.label}</button>
          ))}
          <button
            className="btn small"
            style={{ marginLeft: "auto" }}
            onClick={() => downloadPng(<Comp view={snap.view} format="page" />, `${slug}-${snap.as_of}-${variant}-${tone}.png`, size)}
          >
            Download PNG
          </button>
        </div>
        {!snap.is_current && (
          <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14, padding: "8px 12px", borderRadius: 10, background: "#fff4d6" }}>
            <span>{`Viewing the ${formatMonth(snap.as_of)} snapshot.`}</span>
            <button className="btn secondary small" onClick={() => setSnapId(current.id)}>Back to current</button>
          </div>
        )}
        <div style={{ display: "flex", maxWidth: "100%", overflow: "hidden" }}>
          <ScaledPreview width={size.width} height={size.height} maxWidth={PREVIEW_WIDTH}>
            <Comp view={snap.view} format="page" />
          </ScaledPreview>
        </div>
        {staleEntries.map((e) => (
          <div key={e.slot} style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", fontSize: 13, color: "#5c5c57", padding: "8px 12px", borderRadius: 10, background: "#f4f4f1", border: "1px dashed #c8c8c0" }}>
            <StaleTag />
            <span>
              <strong>{e.tools.join(", ")}</strong>
              {` (${e.slotLabel}) was last confirmed ${e.lastConfirmed ? formatDate(e.lastConfirmed) : "over a year ago"}, over 12 months before this snapshot.`}
            </span>
          </div>
        ))}
        <h2 style={{ fontSize: 18, margin: "18px 0 0" }}>{`Receipts · ${formatMonth(snap.as_of)}`}</h2>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>
          Each slot links to the public posts it was compiled from. Dashed chips are not usage claims.
        </p>
        {snap.entries.map((e) => (
          <EntryEvidence key={e.slot} entry={e} />
        ))}
      </section>

      <aside style={{ display: "flex", flexDirection: "column", gap: 0, flex: "1 1 320px", minWidth: 280 }}>
        <h2 style={{ fontSize: 18, margin: "0 0 12px" }}>Timeline</h2>
        <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
          {snapshots.map((s, i) => {
            const active = s.id === snap.id;
            return (
              <li key={s.id} style={{ display: "flex", gap: 14 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 14 }}>
                  <span style={{ width: 14, height: 14, borderRadius: "50%", marginTop: 16, background: active ? "#5b5bd6" : "#fff", border: "3px solid #5b5bd6", flexShrink: 0 }} />
                  {i < snapshots.length - 1 && <span style={{ flex: 1, width: 2, background: "#d8d8f0" }} />}
                </div>
                <button
                  onClick={() => setSnapId(s.id)}
                  aria-pressed={active}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    flex: 1,
                    textAlign: "left",
                    margin: "6px 0",
                    padding: "10px 12px",
                    borderRadius: 12,
                    cursor: "pointer",
                    font: "inherit",
                    color: "inherit",
                    background: active ? "#fff" : "transparent",
                    border: active ? "1px solid #c9c9f2" : "1px solid transparent",
                  }}
                >
                  <span style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                    <strong>{formatMonth(s.as_of)}</strong>
                    {s.is_current && <span style={{ fontSize: 11, fontWeight: 700, color: "#5b5bd6", textTransform: "uppercase" }}>Current</span>}
                    <span style={{ fontSize: 12, color: "#777", marginLeft: "auto" }}>{`${s.view.stats.tool_count} tools`}</span>
                  </span>
                  <DiffView changes={s.view.changes_since_previous} />
                </button>
              </li>
            );
          })}
        </ol>
      </aside>
    </div>
  );
}
