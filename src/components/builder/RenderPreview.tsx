"use client";
import { Component, type ReactNode } from "react";
import { FORMAT_SIZE, type Format, type StackView, type Tone, type VariantId } from "@/core";
import { rendererList, renderers } from "@/renderers";
import { ScaledPreview } from "@/components/render/ScaledPreview";
import s from "./builder.module.css";

export const TONES: Tone[] = ["taste", "meme"];

/** Renderers are developed in parallel; one crashing must not take the page down. */
export class RenderBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean; key: string }> {
  state = { failed: false, key: this.props.resetKey };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  static getDerivedStateFromProps(props: { resetKey: string }, state: { failed: boolean; key: string }) {
    return props.resetKey !== state.key ? { failed: false, key: props.resetKey } : null;
  }
  render() {
    if (this.state.failed) return <div style={{ padding: 16, color: "#a12424", fontSize: 13 }}>This design could not render this stack.</div>;
    return this.props.children;
  }
}

export function RenderedStack({ view, variant, tone, format, maxWidth }: { view: StackView; variant: VariantId; tone: Tone; format: Format; maxWidth: number }) {
  const r = renderers[variant];
  const fmt = r.formats.includes(format) ? format : r.formats[0]!;
  const Comp = r.components[tone];
  const size = FORMAT_SIZE[fmt];
  return (
    <ScaledPreview width={size.width} height={size.height} maxWidth={maxWidth}>
      <RenderBoundary resetKey={`${view.rev}-${variant}-${tone}-${fmt}`}>
        <Comp view={view} format={fmt} />
      </RenderBoundary>
    </ScaledPreview>
  );
}

/** Thumbnails of every renderer × tone; clicking one selects it. */
export function VariantPicker({ view, variant, tone, format = "og", thumbWidth = 196, onPick }: {
  view: StackView; variant: VariantId; tone: Tone; format?: Format; thumbWidth?: number;
  onPick: (v: VariantId, t: Tone) => void;
}) {
  return (
    <div className={s.thumbs} role="group" aria-label="Design">
      {rendererList.flatMap((r) =>
        TONES.map((t) => (
          <button key={`${r.id}-${t}`} type="button" className={s.thumb} aria-pressed={variant === r.id && tone === t} onClick={() => onPick(r.id, t)}>
            <RenderedStack view={view} variant={r.id} tone={t} format={format} maxWidth={thumbWidth} />
            <span className={s.thumbLabel}><strong>{r.name}</strong>{t}</span>
          </button>
        )),
      )}
    </div>
  );
}
