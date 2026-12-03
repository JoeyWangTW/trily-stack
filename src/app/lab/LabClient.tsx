"use client";
import { useEffect, useState } from "react";
import { FORMAT_SIZE, type Format, type Renderer, type StackView, type Tone } from "@/core/types";
import { rendererList } from "@/renderers";
import { LOGO_LAYOUTS, LOGO_LAYOUT_NAME, labelLogoComponents, type LogoLayout } from "@/renderers/label";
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

/**
 * Lab state lives in the query string so a single option can be linked, e.g.
 * `/lab/?style=label&vibe=taste&logos=a&format=page&fixture=karpathy`.
 * style = renderer id | all, vibe = taste | meme | both, logos = current | a | b (label only).
 */
interface LabState {
  format: Format;
  caseId: string;
  style: string;
  vibe: Tone | "both";
  logos: LogoLayout;
}

const DEFAULTS: LabState = { format: "og", caseId: "all", style: "all", vibe: "both", logos: "current" };

function readQuery(search: string, cases: Case[]): LabState {
  const q = new URLSearchParams(search);
  const pick = <T extends string>(v: string | null, ok: readonly T[], d: T): T => (v && (ok as readonly string[]).includes(v) ? (v as T) : d);
  return {
    format: pick(q.get("format"), FORMATS, DEFAULTS.format),
    caseId: pick(q.get("fixture"), ["all", ...cases.map((c) => c.id)], DEFAULTS.caseId),
    style: pick(q.get("style"), ["all", ...rendererList.map((r) => r.id)], DEFAULTS.style),
    vibe: pick(q.get("vibe"), ["both", ...TONES], DEFAULTS.vibe),
    logos: pick(q.get("logos"), LOGO_LAYOUTS, DEFAULTS.logos),
  };
}

function writeQuery(s: LabState) {
  const q = new URLSearchParams();
  if (s.style !== DEFAULTS.style) q.set("style", s.style);
  if (s.vibe !== DEFAULTS.vibe) q.set("vibe", s.vibe);
  if (s.logos !== DEFAULTS.logos) q.set("logos", s.logos);
  if (s.format !== DEFAULTS.format) q.set("format", s.format);
  if (s.caseId !== DEFAULTS.caseId) q.set("fixture", s.caseId);
  const qs = q.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
}

function components(r: Renderer, logos: LogoLayout): Renderer["components"] {
  return r.id === "label" ? labelLogoComponents[logos] : r.components;
}

export function LabClient({ cases }: { cases: Case[] }) {
  const [state, setState] = useState<LabState>(DEFAULTS);
  const [cell, setCell] = useState(CELL_WIDTH);
  const [ready, setReady] = useState(false);
  const { format, caseId, style, vibe, logos } = state;

  useEffect(() => {
    // The page is statically exported, so the query string is only known in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(readQuery(window.location.search, cases));
    setReady(true);
    const fit = () => setCell(Math.min(CELL_WIDTH, Math.max(280, window.innerWidth - 32)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [cases]);

  useEffect(() => {
    if (ready) writeQuery(state);
  }, [ready, state]);

  const set = (patch: Partial<LabState>) => setState((s) => ({ ...s, ...patch }));
  const shown = caseId === "all" ? cases : cases.filter((c) => c.id === caseId);
  const renderers = style === "all" ? rendererList : rendererList.filter((r) => r.id === style);
  const tones = vibe === "both" ? TONES : [vibe];
  const size = FORMAT_SIZE[format];

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Renderer lab</h1>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span className="muted">Style:</span>
          <button className="btn secondary small" aria-pressed={style === "all"} onClick={() => set({ style: "all" })}>all</button>
          {rendererList.map((r) => (
            <button key={r.id} className="btn secondary small" data-style={r.id} aria-pressed={style === r.id} onClick={() => set({ style: r.id })}>{r.name}</button>
          ))}
          <span className="muted" style={{ marginLeft: 16 }}>Vibe:</span>
          {(["both", ...TONES] as const).map((v) => (
            <button key={v} className="btn secondary small" data-vibe={v} aria-pressed={vibe === v} onClick={() => set({ vibe: v })}>{v}</button>
          ))}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span className="muted">Format:</span>
          {FORMATS.map((f) => (
            <button key={f} className="btn secondary small" data-format={f} aria-pressed={format === f} onClick={() => set({ format: f })}>
              {f === "page" ? "page" : `${f} ${FORMAT_SIZE[f].width}×${FORMAT_SIZE[f].height}`}
            </button>
          ))}
          <span className="muted" style={{ marginLeft: 16 }}>Fixture:</span>
          <button className="btn secondary small" aria-pressed={caseId === "all"} onClick={() => set({ caseId: "all" })}>all</button>
          {cases.map((c) => (
            <button key={c.id} className="btn secondary small" data-fixture={c.id} aria-pressed={caseId === c.id} onClick={() => set({ caseId: c.id })}>{c.id}</button>
          ))}
        </div>
        {renderers.some((r) => r.id === "label") ? (
          <div role="group" aria-label="Label logos" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <span className="muted">Label logos:</span>
            {LOGO_LAYOUTS.map((l) => (
              <button key={l} className="btn secondary small" data-logos={l} aria-pressed={logos === l} onClick={() => set({ logos: l })}>
                {LOGO_LAYOUT_NAME[l]}
              </button>
            ))}
          </div>
        ) : null}
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>
          Label logos A and B are lab-only previews: profiles, shared links and the builder still show the Current label. The URL follows your picks, so any view can be linked.
        </p>
      </div>

      {renderers.map((r) => {
        const comps = components(r, logos);
        const name = r.id === "label" && logos !== "current" ? `${r.name} ${logos.toUpperCase()}` : r.name;
        return (
          <section key={r.id} data-renderer={r.id} style={{ marginBottom: 48 }}>
            <h2 style={{ borderBottom: "2px solid #111", paddingBottom: 6 }}>
              {`${r.name} (${r.id})`}
              {r.id === "label" ? <span className="muted" style={{ fontSize: 16, fontWeight: 400, marginLeft: 10 }}>{`logos: ${LOGO_LAYOUT_NAME[logos]}`}</span> : null}
            </h2>
            {!r.formats.includes(format) && <p className="muted">{`${r.name} does not support ${format}.`}</p>}
            {r.formats.includes(format) &&
              shown.map((c) => (
                <div key={c.id} style={{ marginBottom: 28 }}>
                  <h3 style={{ fontSize: 15, margin: "8px 0" }}>{c.label}</h3>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
                    {tones.map((tone) => {
                      const Comp = comps[tone];
                      const file = `${r.id}${r.id === "label" && logos !== "current" ? `-${logos}` : ""}-${tone}-${format}-${c.id}.png`;
                      return (
                        <figure key={tone} data-tone={tone} style={{ margin: 0 }}>
                          <figcaption style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, width: cell }}>
                            <strong>{`${name} · ${tone}`}</strong>
                            <button className="btn small" data-download={file} onClick={() => downloadPng(<Comp view={c.view} format={format} />, file, size)}>
                              Download PNG
                            </button>
                          </figcaption>
                          <ScaledPreview width={size.width} height={size.height} maxWidth={cell}>
                            <Comp view={c.view} format={format} />
                          </ScaledPreview>
                          <pre style={{ width: cell, whiteSpace: "pre-wrap", fontSize: 12, color: "#555" }}>{r.shareCopy[tone](c.view)}</pre>
                        </figure>
                      );
                    })}
                  </div>
                </div>
              ))}
          </section>
        );
      })}
    </div>
  );
}
