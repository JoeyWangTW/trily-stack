"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { brand } from "@/config/brand";
import { decodeShareHash, viewOf } from "@/data";
import { renderers } from "@/renderers";
import { ScaledPreview } from "@/components/render/ScaledPreview";

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export function SharedStack() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const doc = hash ? decodeShareHash(hash) : null;
  if (!doc) {
    return (
      <div>
        <h1>No stack here</h1>
        <p className="muted">This link has no stack in it, or it is broken.</p>
        <Link className="btn" href="/build/">{brand.ctaBuild}</Link>
      </div>
    );
  }
  const view = viewOf(doc);
  const r = renderers[doc.stack.default_variant];
  const Comp = r.components[doc.stack.default_tone];
  return (
    <div>
      <ScaledPreview width={1080} maxWidth={900}>
        <Comp view={view} format="page" />
      </ScaledPreview>
      <p style={{ marginTop: 24 }}>
        <Link className="btn" href="/build/">{brand.ctaBuild}</Link>
      </p>
    </div>
  );
}
