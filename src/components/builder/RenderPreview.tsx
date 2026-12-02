"use client";
import { Component, useLayoutEffect, useRef, useState, type ReactNode } from "react";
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

const THUMB_GAP = 12;
const THUMB_CHROME = 12; // 2px border + 4px padding on each side

/** Thumbnails of every renderer × tone in `columns` equal columns that fill the container; clicking one selects it. */
export function VariantPicker({ view, variant, tone, format = "og", columns = 2, onPick }: {
  view: StackView; variant: VariantId; tone: Tone; format?: Format; columns?: number;
  onPick: (v: VariantId, t: Tone) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const thumbWidth = Math.max(120, Math.floor((width - THUMB_GAP * (columns - 1)) / columns) - THUMB_CHROME);
  return (
    <div ref={ref} className={s.thumbs} role="group" aria-label="Design">
      {width > 0 && rendererList.flatMap((r) =>
        TONES.map((t) => (
          <button key={`${r.id}-${t}`} type="button" className={s.thumb} style={{ width: thumbWidth + THUMB_CHROME }}
            aria-pressed={variant === r.id && tone === t} onClick={() => onPick(r.id, t)}>
            <RenderedStack view={view} variant={r.id} tone={t} format={format} maxWidth={thumbWidth} />
            <span className={s.thumbLabel}><strong>{r.name}</strong><span>{t === "taste" ? "Taste" : "Meme"}</span>{variant === r.id && tone === t && <span className={s.current}>current</span>}</span>
          </button>
        )),
      )}
    </div>
  );
}
