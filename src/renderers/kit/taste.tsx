// Kit / taste: clean box art, model-maker fine print, part numbers. No jokes.
import type { RendererProps, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { PoweredBy, frameStyle } from "../shared";
import { GRADES, allocate, buildRunners, charsFor, fitParts, gradeIndex, truncate, verDate, wrapLines, type KitRunner } from "./model";
import { Runner, fitStack, frameOverhead, tabWidth, type KitTheme } from "./parts";

const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'SFMono-Regular', Menlo, Consolas, 'DejaVu Sans Mono', monospace";
const INK = "#16181d";
const PAPER = "#f1f0eb";
const BLUE = "#1f4fa3";
const RED = "#c8102e";
const YELLOW = "#f2b705";

const theme: KitTheme = {
  frame: "#a9aeb5",
  frameEdge: "#8d939b",
  part: "#d3d6db",
  partEdge: "#7f858d",
  partShade: "#9fa4ab",
  ink: INK,
  muted: "#5f6670",
  font: SANS,
  mono: MONO,
  tabInk: "#ffffff",
};

/** Three-colour stripe used on the box. */
function Stripe({ height = 6 }: { height?: number }) {
  return (
    <div style={{ display: "flex", height, width: "100%" }}>
      <div style={{ display: "flex", flexGrow: 3, background: BLUE }} />
      <div style={{ display: "flex", flexGrow: 1, background: RED }} />
      <div style={{ display: "flex", flexGrow: 1, background: YELLOW }} />
    </div>
  );
}

/** Line-art mech head, the box-art illustration. */
export function MechHead({ size, line = "#5c6370" }: { size: number; line?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200">
      <path d="M100 74 L34 18 L46 16 L100 60 L154 16 L166 18 Z" fill={YELLOW} stroke={line} strokeWidth={1.5} />
      <path d="M58 74 Q100 50 142 74 L152 122 L130 154 H70 L48 122 Z" fill="none" stroke={line} strokeWidth={2.5} />
      <path d="M66 84 Q100 70 134 84" fill="none" stroke={line} strokeWidth={1.5} />
      <path d="M94 58 H106 V84 H94 Z" fill={RED} stroke={line} strokeWidth={1.5} />
      <path d="M66 102 L92 110 L88 116 L64 108 Z M134 102 L108 110 L112 116 L136 108 Z" fill="#7fd1ff" stroke={line} strokeWidth={1.5} />
      <path d="M80 126 H120 L114 152 H86 Z" fill="none" stroke={line} strokeWidth={2} />
      <path d="M92 132 V146 M100 132 V146 M108 132 V146" stroke={line} strokeWidth={2} />
      <path d="M30 184 H170 M30 178 V190 M170 178 V190" stroke={line} strokeWidth={1} />
      <path d="M186 50 V154 M180 50 H192 M180 154 H192" stroke={line} strokeWidth={1} />
    </svg>
  );
}

function GradeBadge({ view, runners, s = 1, dark = true }: { view: StackView; runners: KitRunner[]; s?: number; dark?: boolean }) {
  const g = GRADES[gradeIndex(view, runners)];
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", flexShrink: 0 }}>
      <div style={{ display: "flex", padding: `${Math.round(2 * s)}px ${Math.round(14 * s)}px`, background: dark ? "#ffffff" : INK, color: dark ? INK : "#ffffff", fontFamily: SANS, fontWeight: 900, fontSize: Math.round(64 * s), lineHeight: 1, letterSpacing: -1 }}>
        {g.code}
      </div>
      <div style={{ display: "flex", marginTop: Math.round(8 * s), fontFamily: SANS, fontWeight: 700, fontSize: Math.round(13 * s), letterSpacing: 4 * s, color: dark ? "#ffffff" : INK }}>
        {g.name.toUpperCase()}
      </div>
      <div style={{ display: "flex", marginTop: Math.round(3 * s), fontFamily: MONO, fontSize: Math.round(11 * s), letterSpacing: 1, color: dark ? "#9aa1ab" : "#5f6670" }}>
        {`${g.scale} SCALE`}
      </div>
    </div>
  );
}

function TitleBlock({ view, width, s = 1, lines = 2 }: { view: StackView; width: number; s?: number; lines?: number }) {
  const fs = Math.round(34 * s);
  const title = wrapLines(view.title.toUpperCase(), charsFor(width, fs, 0.74), lines);
  const owner = view.owner.handle ? `${view.owner.display_name} · @${view.owner.handle}` : view.owner.display_name;
  return (
    <div style={{ display: "flex", flexDirection: "column", width }}>
      <div style={{ display: "flex", fontFamily: MONO, fontSize: Math.round(12 * s), letterSpacing: 2, color: "#9aa1ab" }}>{`AI STACK MODEL KIT · Ver. ${verDate(view.as_of)}`}</div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: Math.round(8 * s) }}>
        {title.map((l, i) => (
          <div key={i} style={{ display: "flex", fontFamily: SANS, fontWeight: 800, fontSize: fs, lineHeight: 1.05, letterSpacing: 0.5, color: "#ffffff", whiteSpace: "nowrap" }}>
            {l}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", marginTop: Math.round(10 * s), fontFamily: SANS, fontSize: Math.round(15 * s), color: "#c7ccd3" }}>
        {truncate(owner, charsFor(width, Math.round(15 * s)))}
      </div>
    </div>
  );
}

function finePrint(view: StackView, runners: KitRunner[]): string {
  const parts = runners.reduce((a, r) => a + r.parts.length, 0);
  return [
    `${parts} PART${parts === 1 ? "" : "S"} ON ${runners.length} RUNNER${runners.length === 1 ? "" : "S"}`,
    view.stats.cost_monthly_usd ? `MSRP $${view.stats.cost_monthly_usd}/MO` : "",
    `LOT ${view.rev.slice(0, 8).toUpperCase()}`,
    view.owner.unofficial ? "UNOFFICIAL BUILD" : "",
  ]
    .filter(Boolean)
    .join("  ·  ");
}

function Footer({ view, runners, s = 1, color = "#5f6670", host = true }: { view: StackView; runners: KitRunner[]; s?: number; color?: string; host?: boolean }) {
  return (
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", fontFamily: MONO, fontSize: Math.round(11 * s), letterSpacing: 1, color }}>{finePrint(view, runners)}</div>
      <div style={{ display: "flex", alignItems: "center" }}>
        {host ? <div style={{ display: "flex", fontFamily: MONO, fontSize: Math.round(11 * s), color, marginLeft: 16, marginRight: 12 }}>{brand.displayHost}</div> : null}
        <div style={{ display: "flex", marginLeft: 16 }}>
          <PoweredBy color={INK} size={Math.round(13 * s)} />
        </div>
      </div>
    </div>
  );
}


function TastePage({ view }: { view: StackView }) {
  const runners = buildRunners(view);
  const width = 1080 - 80;
  return (
    <div style={frameStyle("page", { background: PAPER, color: INK, fontFamily: SANS })}>
      <div style={{ display: "flex", flexDirection: "column", background: INK }}>
        <div style={{ display: "flex", alignItems: "center", padding: "36px 40px 28px" }}>
          <GradeBadge view={view} runners={runners} />
          <div style={{ display: "flex", marginLeft: 36, flexGrow: 1 }}>
            <TitleBlock view={view} width={620} />
          </div>
          <MechHead size={150} />
        </div>
        <Stripe height={8} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "28px 40px 8px" }}>
        {runners.map((r, i) => (
          <Runner key={r.key} runner={r} index={i} s={1} theme={theme} width={width} fitted={fitParts(r.parts, width - tabWidth(1) - frameOverhead(1), 1)} style={{ marginBottom: 18, background: "#f7f6f2" }} />
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "8px 40px 28px" }}>
        <div style={{ display: "flex", height: 1, background: "#c9c9c2", marginBottom: 12 }} />
        <Footer view={view} runners={runners} />
      </div>
    </div>
  );
}

function TasteOg({ view }: { view: StackView }) {
  const runners = buildRunners(view);
  const pad = 24;
  const avail = 630 - pad * 2 - 30;
  const gap = 12;
  const width = 1200 - 380 - pad * 2;
  const { s, fitted } = fitStack(runners, width, avail, gap, theme, 1.1);
  return (
    <div style={frameStyle("og", { flexDirection: "row", background: PAPER, fontFamily: SANS })}>
      <div style={{ display: "flex", flexDirection: "column", width: 380, flexShrink: 0, background: INK }}>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: "34px 32px 20px" }}>
          <GradeBadge view={view} runners={runners} s={0.9} />
          <div style={{ display: "flex", marginTop: 26 }}>
            <TitleBlock view={view} width={316} s={0.82} lines={3} />
          </div>
          <div style={{ display: "flex", flexGrow: 1, alignItems: "flex-end", justifyContent: "flex-end" }}>
            <MechHead size={150} />
          </div>
        </div>
        <Stripe height={8} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: pad }}>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center" }}>
          {runners.map((r, i) => (
            <Runner
              key={r.key}
              runner={r}
              index={i}
              s={s}
              theme={theme}
              width={width}
              fitted={fitted[i]!}
              style={{ marginBottom: i < runners.length - 1 ? gap : 0, background: "#f7f6f2" }}
            />
          ))}
        </div>
        <div style={{ display: "flex", marginTop: 10 }}>
          <div style={{ display: "flex", flexGrow: 1 }}>
            <Footer view={view} runners={runners} s={0.9} host={false} />
          </div>
        </div>
      </div>
    </div>
  );
}

function TasteBanner({ view }: { view: StackView }) {
  const runners = buildRunners(view);
  // Avatar covers the bottom-left on X; content sits from x=400 to the right.
  const left = 400;
  const width = 1500 - left - 40;
  const s = runners.length <= 2 ? 1.05 : 0.9;
  const fitted = allocate(runners, width, s, frameOverhead(s));
  return (
    <div style={frameStyle("banner", { background: PAPER, fontFamily: SANS })}>
      <div style={{ display: "flex", flexDirection: "column", background: INK }}>
        <div style={{ display: "flex", alignItems: "center", height: 150, padding: "0 40px" }}>
          <div style={{ display: "flex", width: left - 40, flexShrink: 0 }}>
            <GradeBadge view={view} runners={runners} s={0.85} />
          </div>
          <div style={{ display: "flex" }}>
            <TitleBlock view={view} width={820} s={0.8} lines={1} />
          </div>
          <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}>
            <MechHead size={120} />
          </div>
        </div>
        <Stripe height={6} />
      </div>
      <div style={{ display: "flex", flexDirection: "row", flexGrow: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", width: left, flexShrink: 0, padding: "24px 40px" }}>
          <div style={{ display: "flex", fontFamily: MONO, fontSize: 11, letterSpacing: 2, color: "#5f6670", marginBottom: 8 }}>CONTENTS</div>
          {runners.map((r, i) => (
            <div key={r.key} style={{ display: "flex", fontFamily: MONO, fontSize: 11, lineHeight: 1.5, color: "#5f6670", whiteSpace: "nowrap" }}>
              {truncate(`${r.letter}  ${r.label.toUpperCase()} ×${r.parts.length}${r.spec[0] ? ` · ${r.spec[0].toUpperCase()}` : ""}${fitted[i]!.overflow ? ` · +${fitted[i]!.overflow} IN BAG` : ""}`, 44)}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: "20px 40px 18px 0" }}>
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", flexDirection: "row" }}>
              {runners.map((r, i) => (
                <Runner key={r.key} runner={r} index={i} s={s} theme={theme} tab="top" fitted={fitted[i]!} finePrint={false} style={{ marginLeft: i ? -Math.round(6 * s) : 0, background: "#f7f6f2" }} />
              ))}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginTop: 12 }}>
            <div style={{ display: "flex", fontFamily: MONO, fontSize: 11, letterSpacing: 1, color: "#5f6670", marginRight: 16 }}>{finePrint(view, runners)}</div>
            <PoweredBy color={INK} size={13} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function KitTaste({ view, format }: RendererProps) {
  if (format === "og") return <TasteOg view={view} />;
  if (format === "banner") return <TasteBanner view={view} />;
  return <TastePage view={view} />;
}
