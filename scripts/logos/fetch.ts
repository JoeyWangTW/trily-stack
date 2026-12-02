// pnpm logos:fetch — download every tool's icon into public/logos/<tool-id>.png (128x128, re-encoded)
// and point tools.json `logo_url` at it. Build-prep only: the site never hotlinks a logo at runtime.
//
// Sources, in order, all without API keys:
//   1. icons declared in the homepage HTML (apple-touch-icon first, then the largest icon), plus /apple-touch-icon.png
//   2. https://www.google.com/s2/favicons?domain=<domain>&sz=128
//   3. https://icons.duckduckgo.com/ip3/<domain>.ico
// Anything under MIN_SIZE px or identical to the generic globe placeholder is skipped.
// Tools with no homepage, or with no usable icon, keep `logo_url: null` (renderers fall back to a letter badge).
//
// Usage: pnpm logos:fetch [--force] [tool-id ...]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { logoPath } from "./paths";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const TOOLS = join(ROOT, "data/seed/tools.json");
const OUT = join(ROOT, "public/logos");
const SIZE = 128;
const MIN_SIZE = 48;
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";

interface Tool {
  id: string;
  homepage?: string | null;
  logo_url: string | null;
}

async function get(url: string): Promise<{ buf: Buffer; type: string; url: string } | null> {
  try {
    const res = await fetch(url, { headers: { "user-agent": UA, accept: "*/*" }, redirect: "follow", signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    return { buf: Buffer.from(await res.arrayBuffer()), type: res.headers.get("content-type") ?? "", url: res.url };
  } catch {
    return null;
  }
}

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

/** Icons declared in <link rel="...icon..."> tags, best first. */
export function iconLinks(html: string, base: string): string[] {
  const found: { href: string; score: number }[] = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const rel = /\brel\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase() ?? "";
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (!href || !/(^|\s)(icon|apple-touch-icon(-precomposed)?|shortcut icon)(\s|$)/.test(rel)) continue;
    const sizes = /\bsizes\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] ?? "";
    const px = Math.max(0, ...sizes.split(/\s+/).map((s) => (s === "any" ? 512 : Number(s.split("x")[0]) || 0)));
    const svg = /\.svg(\?|$)/i.test(href) || /image\/svg/i.test(tag);
    const score = (rel.includes("apple-touch-icon") ? 1000 : 0) + (svg ? 600 : 0) + (px || (rel.includes("apple") ? 180 : 32));
    try {
      found.push({ href: new URL(href.replace(/&amp;/g, "&"), base).toString(), score });
    } catch {
      /* bad href */
    }
  }
  return [...new Set(found.sort((a, b) => b.score - a.score).map((f) => f.href))];
}

/** Pull the largest PNG frame out of an .ico container; sharp can't read ICO itself. */
export function pngFromIco(buf: Buffer): Buffer | null {
  if (buf.length < 6 || buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) return null;
  let best: { size: number; data: Buffer } | null = null;
  for (let i = 0; i < buf.readUInt16LE(4); i++) {
    const e = 6 + i * 16;
    if (e + 16 > buf.length) break;
    const w = buf[e] || 256;
    const len = buf.readUInt32LE(e + 8);
    const off = buf.readUInt32LE(e + 12);
    const data = buf.subarray(off, off + len);
    if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) && (!best || w > best.size)) best = { size: w, data };
  }
  return best?.data ?? null;
}

/** Decode and re-encode to a square 128px PNG, or null if too small / not an image. */
async function normalize(raw: Buffer, svg: boolean): Promise<Buffer | null> {
  const input = pngFromIco(raw) ?? raw;
  try {
    const img = sharp(input, svg ? { density: 384 } : {});
    const meta = await img.metadata();
    if (!svg && Math.min(meta.width ?? 0, meta.height ?? 0) < MIN_SIZE) return null;
    return await img.resize(SIZE, SIZE, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ compressionLevel: 9 }).toBuffer();
  } catch {
    return null;
  }
}

async function placeholders(): Promise<Set<string>> {
  // Both services answer unknown domains with a generic globe; remember its bytes so we never commit it.
  const fake = "no-such-domain-trily-placeholder.invalid";
  const out = new Set<string>();
  for (const u of [`https://www.google.com/s2/favicons?domain=${fake}&sz=128`, `https://icons.duckduckgo.com/ip3/${fake}.ico`]) {
    const r = await get(u);
    if (r) out.add(sha(r.buf));
  }
  return out;
}

async function fetchLogo(homepage: string, skip: Set<string>): Promise<{ png: Buffer; source: string } | null> {
  const domain = new URL(homepage).hostname;
  const candidates: string[] = [];
  const page = await get(homepage);
  if (page && /html/i.test(page.type)) candidates.push(...iconLinks(page.buf.toString("utf8"), page.url));
  const origin = new URL(page?.url ?? homepage).origin;
  candidates.push(`${origin}/apple-touch-icon.png`);
  candidates.push(`https://www.google.com/s2/favicons?domain=${domain}&sz=128`);
  candidates.push(`https://icons.duckduckgo.com/ip3/${domain}.ico`);
  for (const url of [...new Set(candidates)]) {
    const r = await get(url);
    if (!r || skip.has(sha(r.buf)) || /html/i.test(r.type)) continue;
    const png = await normalize(r.buf, /svg/i.test(r.type) || /\.svg(\?|$)/i.test(url));
    if (png) return { png, source: url };
  }
  return null;
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const only = new Set(args.filter((a) => !a.startsWith("--")));
  const doc = JSON.parse(readFileSync(TOOLS, "utf8")) as { tools: Tool[] };
  mkdirSync(OUT, { recursive: true });
  const skip = await placeholders();
  const byHomepage = new Map<string, Buffer | null>();
  for (const t of doc.tools) {
    if (only.size && !only.has(t.id)) continue;
    const file = join(OUT, `${t.id}.png`);
    if (!t.homepage) {
      t.logo_url = null;
      console.log(`- ${t.id}: no homepage, letter badge`);
      continue;
    }
    if (!force && existsSync(file)) {
      t.logo_url = logoPath(t.id);
      console.log(`= ${t.id}: kept existing`);
      continue;
    }
    const key = new URL(t.homepage).origin;
    let png = byHomepage.get(key);
    if (png === undefined) {
      const hit = await fetchLogo(t.homepage, skip);
      png = hit?.png ?? null;
      byHomepage.set(key, png);
      if (hit) console.log(`+ ${t.id}: ${hit.source}`);
    } else if (png) console.log(`+ ${t.id}: same as ${key}`);
    if (png) {
      writeFileSync(file, png);
      t.logo_url = logoPath(t.id);
    } else {
      t.logo_url = null;
      console.log(`! ${t.id}: no usable icon for ${t.homepage}, letter badge`);
    }
  }
  writeFileSync(TOOLS, `${JSON.stringify(doc, null, 2)}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
