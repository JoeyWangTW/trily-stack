"use client";
// Page-chrome avatar for a self-reported X handle (never inside renderer images).
// TODO: swap to the shared xAvatarUrl/<Avatar> from src/components/people once it lands.
import { useState } from "react";
import { Avatar } from "@/components/people/Avatar";

export function xAvatarUrl(handle: string): string {
  return `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`;
}

export function xProfileUrl(handle: string): string {
  return `https://x.com/${encodeURIComponent(handle)}`;
}

/** X avatar with an initials fallback when the image fails or no handle is given. */
export function XAvatar({ handle, name, size = 48 }: { handle?: string; name: string; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!handle || failed === handle) return <Avatar name={name || handle || "?"} seed={handle || name} size={size} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, external avatar
    <img
      key={handle}
      src={xAvatarUrl(handle)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(handle)}
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0, background: "#eee" }}
    />
  );
}

/** "@handle" linked to the X profile, with the unverified label. */
export function HandleLine({ handle }: { handle: string }) {
  return (
    <span className="muted" style={{ fontSize: 14 }}>
      <a href={xProfileUrl(handle)} target="_blank" rel="noopener noreferrer">{`@${handle}`}</a>
      {" · self-reported, unverified"}
    </span>
  );
}
