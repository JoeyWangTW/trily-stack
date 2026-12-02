"use client";
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { toPng } from "html-to-image";

/** Render an element offscreen at native size and download it as PNG. */
export async function downloadPng(element: ReactElement, filename: string, size: { width: number; height: number | null }): Promise<void> {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-100000px;top:0;";
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(element));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const node = host.firstElementChild as HTMLElement;
    const dataUrl = await toPng(node, { pixelRatio: 1, width: size.width, height: size.height ?? node.offsetHeight, cacheBust: true });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.click();
  } finally {
    root.unmount();
    host.remove();
  }
}
