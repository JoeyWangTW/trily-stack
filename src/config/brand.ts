// ALL brand strings live here. The product name will change; never hard-code it elsewhere.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/trily-stack";

export const brand = {
  name: "Trily",
  poweredBy: "powered by Trily",
  tagline: "Share your AI stack.",
  description: "Build and share your AI stack: coding agents, personal agents, dictation and memory.",
  ctaBuild: "Build your stack",
  /** Public origin + basePath, no trailing slash. */
  siteUrl: `https://joeywangtw.github.io${basePath}`,
  /** Short host shown on images. */
  displayHost: "joeywangtw.github.io/trily-stack",
  colors: { ink: "#111111", paper: "#fafaf7", accent: "#5b5bd6", meme: "#ffe14d" },
} as const;

export type Brand = typeof brand;
