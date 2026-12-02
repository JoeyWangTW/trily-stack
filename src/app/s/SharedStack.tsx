"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { brand } from "@/config/brand";
import { FORMAT_SIZE, type Format, type StackDoc, type Tone, type VariantId } from "@/core";
import { decodeShareHash, shareUrl, viewOf } from "@/data";
import { renderers } from "@/renderers";
import { downloadPng } from "@/components/render/exportPng";
import { PoweredByMark } from "@/components/brand/PoweredByMark";
import { RenderBoundary, RenderedStack, VariantPicker } from "@/components/builder/RenderPreview";
import { intentText, xIntentUrl } from "@/components/builder/model";
import { siteOrigin } from "@/components/builder/storage";
import s from "@/components/builder/builder.module.css";

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

const noopSubscribe = () => () => {};

export function SharedStack() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  if (hash === null) return <p className="muted">Loading stack…</p>;
  const doc = hash ? decodeShareHash(hash) : null;
  if (!doc) {
    return (
      <div className={s.shareLayout}>
        <h1>No stack here</h1>
        <p className="muted">This link has no stack in it, or it is broken.</p>
        <Link className="btn" href="/build/">{brand.ctaBuild}</Link>
        <PoweredByMark />
      </div>
    );
  }
  return <SharedStackView key={hash} doc={doc} hash={hash} />;
}

function useViewportWidth() {
  return useSyncExternalStore(
    (cb) => { window.addEventListener("resize", cb); return () => window.removeEventListener("resize", cb); },
    () => window.innerWidth,
    () => 1080,
  );
}

function SharedStackView({ doc, hash }: { doc: StackDoc; hash: string }) {
  const [variant, setVariant] = useState<VariantId>(doc.stack.default_variant);
  const [tone, setTone] = useState<Tone>(doc.stack.default_tone);
  const [busy, setBusy] = useState<Format | null>(null);
  const vw = useViewportWidth();
  const origin = useSyncExternalStore(noopSubscribe, siteOrigin, () => brand.siteUrl);
  const view = viewOf(doc);
  const r = renderers[variant];
  const url = shareUrl(doc, origin);
  let copy = "";
  try {
    copy = intentText(r.shareCopy[tone](view));
  } catch {
    copy = `${view.title}. ${brand.poweredBy}`;
  }
  const handle = view.owner.handle;

  const download = async (format: Format) => {
    if (!r.formats.includes(format)) return;
    const Comp = r.components[tone];
    setBusy(format);
    try {
      await downloadPng(
        <RenderBoundary resetKey="x"><Comp view={view} format={format} /></RenderBoundary>,
        `${view.slug}-${variant}-${tone}-${format}.png`,
        FORMAT_SIZE[format],
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={s.shareLayout}>
      <div style={{ textAlign: "center" }}>
        <h1 style={{ margin: 0 }}>{view.title}</h1>
        {handle && <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>{`@${handle} · self-reported, unverified`}</p>}
      </div>

      <div className={s.toolbar}>
        <a className="btn" href={xIntentUrl(copy, url)} target="_blank" rel="noopener noreferrer">Share on X</a>
        <button type="button" className="btn secondary" disabled={!r.formats.includes("og") || busy !== null} onClick={() => download("og")}>
          {busy === "og" ? "Rendering…" : "Download image"}
        </button>
        <button type="button" className="btn secondary" disabled={!r.formats.includes("banner") || busy !== null} onClick={() => download("banner")}>
          {busy === "banner" ? "Rendering…" : "Download banner"}
        </button>
      </div>

      <div className={s.previewWrap}>
        <RenderedStack view={view} variant={variant} tone={tone} format="page" maxWidth={Math.min(900, vw - 40)} />
      </div>

      <section style={{ width: "100%", maxWidth: 900 }}>
        <h2 style={{ fontSize: 16, margin: "8px 0" }}>Other designs</h2>
        <VariantPicker view={view} variant={variant} tone={tone} thumbWidth={vw < 600 ? Math.floor((vw - 76) / 2) : 180}
          onPick={(v, t) => { setVariant(v); setTone(t); }} />
      </section>

      <div className={s.toolbar}>
        <Link className="btn" href="/build/">{brand.ctaBuild}</Link>
        <a className="btn secondary" href={`${origin}/build/${hash}`}>Remix / edit a copy</a>
      </div>
    </div>
  );
}
