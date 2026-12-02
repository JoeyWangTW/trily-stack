"use client";
import { useEffect, useRef, useState } from "react";
import { xAvatarUrl } from "./xAvatar";

export { normalizeXHandle, xAvatarUrl, xProfileUrl } from "./xAvatar";

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? `${words[0]![0]}${words[words.length - 1]![0]}` : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

function hue(seed: string): number {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

interface Props {
  name: string;
  seed: string;
  size?: number;
  /** X handle: shows the X profile picture, falling back to initials. */
  handle?: string;
  /** Explicit image URL (wins over `handle`). */
  src?: string | null;
}

/** Round avatar: X profile picture when available, otherwise an initials gradient (same box, no layout jump). */
export function Avatar({ name, seed, size = 56, handle, src }: Props) {
  const url = src || (handle ? xAvatarUrl(handle) : undefined);
  const [failedUrl, setFailedUrl] = useState<string | undefined>();
  const imgRef = useRef<HTMLImageElement>(null);
  const showImg = Boolean(url) && failedUrl !== url;

  // An image that failed before hydration never fires onError in React; catch it here.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailedUrl(url);
  }, [url]);

  const h = hue(seed);
  return (
    <div
      aria-hidden
      style={{
        display: "flex",
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: "50%",
        overflow: "hidden",
        background: `linear-gradient(135deg, hsl(${h} 70% 62%), hsl(${(h + 50) % 360} 70% 48%))`,
        color: "#fff",
        fontWeight: 800,
        fontSize: size * 0.38,
        letterSpacing: 0.5,
      }}
    >
      {initials(name)}
      {showImg && (
        // eslint-disable-next-line @next/next/no-img-element -- remote avatar on a static export (no image optimizer)
        <img
          ref={imgRef}
          src={url}
          alt=""
          width={size}
          height={size}
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(url)}
          style={{ position: "absolute", inset: 0, width: size, height: size, objectFit: "cover" }}
        />
      )}
    </div>
  );
}
