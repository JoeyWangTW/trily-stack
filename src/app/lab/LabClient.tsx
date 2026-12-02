"use client";
import { useState } from "react";
import { FORMAT_SIZE, type Format, type StackView, type Tone } from "@/core/types";
import { rendererList } from "@/renderers";
import { ScaledPreview } from "@/components/render/ScaledPreview";
import { downloadPng } from "@/components/render/exportPng";

interface Case {
  id: string;
  label: string;
  view: StackView;
}

const FORMATS: Format[] = ["page", "og", "banner"];
const TONES: Tone[] = ["taste", "meme"];
const CELL_WIDTH = 560;

export function LabClient({ cases }: { cases: Case[] }) {
  const [format, setFormat] = useState<Format>("og");
  const [caseId, setCaseId] = useState<string>("all");
  const shown = caseId === "all" ? cases : cases.filter((c) => c.id === caseId);
  const size = FORMAT_SIZE[format];

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Renderer lab</h1>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 24 }}>
        <span className="muted">Format:</span>
        {FORMATS.map((f) => (
          <button key={f} className="btn secondary small" aria-pressed={format === f} onClick={() => setFormat(f)}>
            {f === "page" ? "page" : `${f} ${FORMAT_SIZE[f].width}×${FORMAT_SIZE[f].height}`}
          </button>
        ))}
        <span className="muted" style={{ marginLeft: 16 }}>Fixture:</span>
        <button className="btn secondary small" aria-pressed={caseId === "all"} onClick={() => setCaseId("all")}>all</button>
        {cases.map((c) => (
          <button key={c.id} className="btn secondary small" aria-pressed={caseId === c.id} onClick={() => setCaseId(c.id)}>{c.id}</button>
        ))}
      </div>

      {rendererList.map((r) => (
        <section key={r.id} style={{ marginBottom: 48 }}>
          <h2 style={{ borderBottom: "2px solid #111", paddingBottom: 6 }}>{`${r.name} (${r.id})`}</h2>
          {!r.formats.includes(format) && <p className="muted">{`${r.name} does not support ${format}.`}</p>}
          {r.formats.includes(format) &&
            shown.map((c) => (
              <div key={c.id} style={{ marginBottom: 28 }}>
                <h3 style={{ fontSize: 15, margin: "8px 0" }}>{c.label}</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
                  {TONES.map((tone) => {
                    const Comp = r.components[tone];
                    return (
                      <figure key={tone} style={{ margin: 0 }}>
                        <figcaption style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, width: CELL_WIDTH }}>
                          <strong>{tone}</strong>
                          <button
                            className="btn small"
                            onClick={() => downloadPng(<Comp view={c.view} format={format} />, `${r.id}-${tone}-${format}-${c.id}.png`, size)}
                          >
                            Download PNG
                          </button>
                        </figcaption>
                        <ScaledPreview width={size.width} height={size.height} maxWidth={CELL_WIDTH}>
                          <Comp view={c.view} format={format} />
                        </ScaledPreview>
                        <pre style={{ width: CELL_WIDTH, whiteSpace: "pre-wrap", fontSize: 12, color: "#555" }}>{r.shareCopy[tone](c.view)}</pre>
                      </figure>
                    );
                  })}
                </div>
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}
