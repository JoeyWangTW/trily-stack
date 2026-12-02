"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Shows a native-size renderer scaled down to fit `maxWidth` without changing its layout. */
export function ScaledPreview({ width, height, maxWidth, children }: { width: number; height?: number | null; maxWidth: number; children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<number>(height ?? 600);
  const scale = Math.min(1, maxWidth / width);
  useLayoutEffect(() => {
    if (height || !inner.current) return;
    const el = inner.current;
    const ro = new ResizeObserver(() => setMeasured(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [height]);
  const h = height ?? measured;
  return (
    <div style={{ width: width * scale, height: h * scale, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,.12)" }}>
      <div ref={inner} style={{ width, transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
    </div>
  );
}
