// Kit / meme: a loud toy-shelf box. Absurd grades, safety warnings, candy-coloured plastic. Jokes are about the stack, never the person.
import type { RendererProps, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { PoweredBy, frameStyle, itemCount } from "../shared";
import { allocate, buildRunners, charsFor, countKind, fitParts, gradeIndex, truncate, verDate, type KitPart, type KitRunner } from "./model";
import { Runner, fitStack, frameOverhead, tabWidth, type KitTheme } from "./parts";

const HEAVY = "'Arial Black', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'Courier New', 'DejaVu Sans Mono', monospace";
const INK = "#111111";
const YELLOW = brand.colors.meme;
const RED = "#e63946";

export const MEME_GRADES = [
  { code: "HG", name: "Hardly Geared" },
  { code: "RG", name: "Rather Gadgety" },
  { code: "MG", name: "Mostly Glued" },
  { code: "PG", name: "Positively Gratuitous" },
] as const;

const PLASTIC = [
  { frame: "#ff5fa2", frameEdge: "#d63f80", part: "#ff9cc6", partEdge: "#c2336f", partShade: "#d9578f" },
  { frame: "#22b8cf", frameEdge: "#1593a6", part: "#8fe3ef", partEdge: "#138597", partShade: "#4cc3d4" },
  { frame: "#7bc043", frameEdge: "#5d9a2e", part: "#c3ea9e", partEdge: "#4f8a24", partShade: "#94cc63" },
  { frame: "#ff8c1a", frameEdge: "#d96f05", part: "#ffc685", partEdge: "#c46100", partShade: "#f0a04b" },
];

const ROLE_NOTE: Record<KitPart["role"], string> = { primary: "load-bearing", secondary: "spare", specific_tasks: "situational" };

const theme: KitTheme = {
  ...PLASTIC[0]!,
  ink: INK,
  muted: "#3b3b3b",
  font: HEAVY,
  mono: MONO,
  tabInk: "#ffffff",
  tilt: 3,
  upper: true,
  runnerColor: (i) => PLASTIC[i % PLASTIC.length]!,
  roleNote: (p) => ROLE_NOTE[p.role],
  bagLabel: (n) => (n === 1 ? "lost under couch" : "in a mystery bag"),
};

/** Stack-specific jokes, most specific first. Always about the tools, never the person. */
export function warnings(view: StackView, runners: KitRunner[]): string[] {
  const out: string[] = [];
  const models = countKind(view, "model");
  const harnesses = countKind(view, "harness");
  if (models >= 4) out.push(`Contains ${models} models. Loyalty sold separately.`);
  else if (models >= 2) out.push(`${models} models included. Picks a favourite daily.`);
  if (harnesses >= 3) out.push(`${harnesses} harnesses. Still opens the wrong one first.`);
  if (view.stats.cost_monthly_usd) out.push(`MSRP $${view.stats.cost_monthly_usd}/mo. Tokens sold separately.`);
  if (runners.some((r) => r.key === "memory")) out.push("Memory module remembers everything except why.");
  if (runners.some((r) => r.key === "personal_agent")) out.push("Personal agent runs 24/7. Operator does not.");
  if (runners.some((r) => r.key === "dictation")) out.push("Talks back. Mute button not included.");
  if (itemCount(view) <= 2) out.push("Minimalist edition. The box is mostly air.");
  out.push("Instructions: just ask the agent.");
  return out;
}

/** Every numbered part on the runners, methods included (stats.tool_count leaves those out). */
export function partCount(runners: KitRunner[]): number {
  return runners.reduce((a, r) => a + r.parts.length, 0);
}

function possessive(view: StackView): string {
  const first = view.owner.display_name.trim().split(/\s+/)[0] ?? "";
  const who = !first || first.toLowerCase() === "anonymous" ? "MYSTERY" : truncate(first.toUpperCase(), 12);
  return who.endsWith("S") ? `${who}'` : `${who}'S`;
}

function starPoints(n: number, r1: number, r2: number): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function Starburst({ size, top, bottom, rotate = -12 }: { size: number; top: string; bottom: string; rotate?: number }) {
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size, alignItems: "center", justifyContent: "center", flexShrink: 0, transform: `rotate(${rotate}deg)` }}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", top: 0, left: 0 }}>
        <polygon points={starPoints(14, 49, 39)} fill={INK} transform="translate(1.5 2)" />
        <polygon points={starPoints(14, 48, 38)} fill={YELLOW} stroke={INK} strokeWidth={1.5} />
      </svg>
      <div style={{ display: "flex", position: "relative", flexDirection: "column", alignItems: "center", width: size * 0.62 }}>
        <div style={{ display: "flex", fontFamily: HEAVY, fontWeight: 900, fontSize: Math.round(size * 0.2), lineHeight: 1, color: RED }}>{top}</div>
        <div style={{ display: "flex", fontFamily: HEAVY, fontWeight: 900, fontSize: Math.round(size * 0.09), lineHeight: 1.1, color: INK, marginTop: Math.round(size * 0.03), textAlign: "center", justifyContent: "center" }}>{bottom}</div>
      </div>
    </div>
  );
}

function Hazard({ text, height = 34, size = 15 }: { text: string; height?: number; size?: number }) {
  return (
    <div style={{ display: "flex", height, alignItems: "center", justifyContent: "center", background: `repeating-linear-gradient(45deg, ${INK} 0px, ${INK} 14px, #ffd21f 14px, #ffd21f 28px)` }}>
      <div style={{ display: "flex", background: INK, color: "#ffd21f", fontFamily: HEAVY, fontWeight: 900, fontSize: size, letterSpacing: 2, padding: "3px 14px" }}>{text}</div>
    </div>
  );
}

function GradeSticker({ view, runners, s = 1 }: { view: StackView; runners: KitRunner[]; s?: number }) {
  const g = MEME_GRADES[gradeIndex(view, runners)];
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, background: "#ffffff", border: `${Math.round(4 * s)}px solid ${INK}`, padding: `${Math.round(6 * s)}px ${Math.round(12 * s)}px`, transform: "rotate(-4deg)", boxShadow: `${Math.round(5 * s)}px ${Math.round(5 * s)}px 0 ${INK}` }}>
      <div style={{ display: "flex", fontFamily: HEAVY, fontWeight: 900, fontSize: Math.round(56 * s), lineHeight: 1, color: RED }}>{g.code}</div>
      <div style={{ display: "flex", fontFamily: HEAVY, fontWeight: 900, fontSize: Math.round(12 * s), letterSpacing: 1, color: INK, marginTop: Math.round(4 * s) }}>{g.name.toUpperCase()}</div>
    </div>
  );
}

function BoxTitle({ view, s = 1, width }: { view: StackView; s?: number; width: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width }}>
      <div style={{ display: "flex", fontFamily: HEAVY, fontWeight: 900, fontStyle: "italic", fontSize: Math.round(26 * s), color: YELLOW, letterSpacing: 1 }}>{`${possessive(view)} SUPER DELUXE`}</div>
      <div style={{ display: "flex", fontFamily: HEAVY, fontWeight: 900, fontStyle: "italic", fontSize: Math.round(64 * s), lineHeight: 1, color: "#ffffff", textShadow: `${Math.round(4 * s)}px ${Math.round(4 * s)}px 0 ${INK}` }}>AI STACK</div>
      <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: Math.round(13 * s), color: "#ffffff", marginTop: Math.round(8 * s), letterSpacing: 1 }}>
        {truncate(`1/∞ SCALE · AGES 3+ (AGENTS 12+) · Ver. ${verDate(view.as_of)}`, charsFor(width, Math.round(13 * s), 0.62))}
      </div>
    </div>
  );
}

function WarningList({ items, s = 1, width }: { items: string[]; s?: number; width?: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", background: "#ffffff", border: `${Math.round(3 * s)}px solid ${INK}`, padding: `${Math.round(10 * s)}px ${Math.round(14 * s)}px`, ...(width ? { width } : {}) }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: Math.round(6 * s) }}>
        <svg width={Math.round(22 * s)} height={Math.round(20 * s)} viewBox="0 0 22 20">
          <polygon points="11,1 21,19 1,19" fill="#ffd21f" stroke={INK} strokeWidth={2} />
          <path d="M11 7 V13 M11 15.5 V16.5" stroke={INK} strokeWidth={2} />
        </svg>
        <div style={{ display: "flex", marginLeft: Math.round(8 * s), fontFamily: HEAVY, fontWeight: 900, fontSize: Math.round(15 * s), color: INK, letterSpacing: 1 }}>WARNING</div>
      </div>
      {items.map((t) => (
        <div key={t} style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: Math.round(13 * s), color: INK, lineHeight: 1.3, marginTop: Math.round(3 * s) }}>{`• ${t}`}</div>
      ))}
    </div>
  );
}

function MemeFooter({ s = 1, note }: { s?: number; note?: string }) {
  return (
    <div style={{ display: "flex", flexGrow: 1, alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", fontFamily: HEAVY, fontWeight: 900, fontSize: Math.round(14 * s), color: INK }}>BATTERIES (TOKENS) NOT INCLUDED.</div>
      {note ? <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: Math.round(13 * s), color: INK, whiteSpace: "nowrap" }}>{note}</div> : null}
      <PoweredBy color={INK} size={Math.round(14 * s)} />
    </div>
  );
}


function MemePage({ view }: { view: StackView }) {
  const runners = buildRunners(view);
  const width = 1080 - 72;
  return (
    <div style={frameStyle("page", { background: YELLOW, color: INK })}>
      <Hazard text="SOME ASSEMBLY REQUIRED" />
      <div style={{ display: "flex", alignItems: "center", background: RED, padding: "26px 36px", borderBottom: `5px solid ${INK}` }}>
        <GradeSticker view={view} runners={runners} />
        <div style={{ display: "flex", marginLeft: 34, flexGrow: 1 }}>
          <BoxTitle view={view} width={600} />
        </div>
        <Starburst size={170} top={`${partCount(runners)}`} bottom={partCount(runners) === 1 ? "PART! NO GLUE!" : "PARTS! NO GLUE!"} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "26px 36px 6px" }}>
        {runners.map((r, i) => (
          <Runner key={r.key} runner={r} index={i} s={1} theme={theme} width={width} fitted={fitParts(r.parts, width - tabWidth(1) - frameOverhead(1), 1)} style={{ marginBottom: 18, background: "#fff7c2" }} />
        ))}
      </div>
      <div style={{ display: "flex", padding: "0 36px 20px" }}>
        <WarningList items={warnings(view, runners).slice(0, 3)} width={width} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "0 36px 22px" }}>
        <MemeFooter />
      </div>
    </div>
  );
}

function MemeOg({ view }: { view: StackView }) {
  const runners = buildRunners(view);
  const headerH = 150;
  const avail = 630 - headerH - 30 - 44;
  const gap = 10;
  const width = 1200 - 290 - 24 * 3;
  const { s, fitted } = fitStack(runners, width, avail, gap, theme, 1, false);
  return (
    <div style={frameStyle("og", { background: YELLOW })}>
      <div style={{ display: "flex", alignItems: "center", height: headerH, flexShrink: 0, background: RED, padding: "0 28px", borderBottom: `5px solid ${INK}` }}>
        <GradeSticker view={view} runners={runners} s={0.85} />
        <div style={{ display: "flex", marginLeft: 28, flexGrow: 1 }}>
          <BoxTitle view={view} width={700} s={0.8} />
        </div>
        <Starburst size={136} top={`${partCount(runners)}`} bottom={partCount(runners) === 1 ? "PART! NO GLUE!" : "PARTS! NO GLUE!"} />
      </div>
      <div style={{ display: "flex", flexDirection: "row", flexGrow: 1, padding: "18px 24px 0" }}>
        <div style={{ display: "flex", flexDirection: "column", width, justifyContent: "center" }}>
          {runners.map((r, i) => (
            <Runner
              key={r.key}
              runner={r}
              index={i}
              s={s}
              theme={theme}
              width={width}
              finePrint={false}
              fitted={fitted[i]!}
              style={{ marginBottom: i < runners.length - 1 ? gap : 0, background: "#fff7c2" }}
            />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 24, width: 290, justifyContent: "center" }}>
          <WarningList items={warnings(view, runners).slice(0, 3)} s={0.95} />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "8px 24px 14px" }}>
        <MemeFooter s={0.95} />
      </div>
    </div>
  );
}

function MemeBanner({ view }: { view: StackView }) {
  const runners = buildRunners(view);
  // Avatar covers the bottom-left: only the hazard strip and the sticker use the left; content sits center-right.
  const left = 380;
  const width = 1500 - left - 36;
  const s = runners.length <= 2 ? 1.05 : 0.88;
  const fitted = allocate(runners, width, s, frameOverhead(s));
  return (
    <div style={frameStyle("banner", { background: YELLOW })}>
      <Hazard text="SOME ASSEMBLY REQUIRED" height={30} size={14} />
      <div style={{ display: "flex", flexDirection: "row", flexGrow: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", width: left, flexShrink: 0, alignItems: "center", paddingTop: 26 }}>
          <Starburst size={190} top={MEME_GRADES[gradeIndex(view, runners)].code} bottom={MEME_GRADES[gradeIndex(view, runners)].name.toUpperCase()} rotate={-10} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: "16px 36px 14px 0" }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <div style={{ display: "flex", fontFamily: HEAVY, fontWeight: 900, fontStyle: "italic", fontSize: 44, lineHeight: 1, color: RED, textShadow: `3px 3px 0 ${INK}`, whiteSpace: "nowrap" }}>{`${possessive(view)} AI STACK`}</div>
              <div style={{ display: "flex", marginLeft: 14, marginBottom: 4, fontFamily: MONO, fontWeight: 700, fontSize: 13, color: INK, whiteSpace: "nowrap" }}>{`MODEL KIT · Ver. ${verDate(view.as_of)}`}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, alignItems: "center", justifyContent: "center", marginTop: 8 }}>
            <div style={{ display: "flex", flexDirection: "row" }}>
              {runners.map((r, i) => (
                <Runner key={r.key} runner={r} index={i} s={s} theme={theme} tab="top" fitted={fitted[i]!} finePrint={false} style={{ marginLeft: i ? 10 : 0, background: "#fff7c2" }} />
              ))}
            </div>
          </div>
          <div style={{ display: "flex", marginTop: 8 }}>
            <div style={{ display: "flex", flexGrow: 1 }}>
              <MemeFooter s={0.9} note={truncate(warnings(view, runners)[0]!, 50)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function KitMeme({ view, format }: RendererProps) {
  if (format === "og") return <MemeOg view={view} />;
  if (format === "banner") return <MemeBanner view={view} />;
  return <MemePage view={view} />;
}
