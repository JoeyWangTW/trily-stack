// Meme: a slightly crooked Jenga tower. The taller the stack, the more absurd the labels.
import type { RendererProps, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { PoweredBy, STALE_NOTE, STALE_STYLE, ToolBadge, frameStyle, itemCount } from "../shared";
import { buildGhost, buildLayers, capCount, fitRow, fitText, truncate, type Chip, type Ghost, type Layer } from "./model";

const SKY = brand.colors.meme;
const INK = "#111";
const WOOD = "#f3c47e";
const WOOD_EDGE = "#c98a3c";
const FONT = "Impact, 'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const BODY = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";

const QUIP: Record<string, string> = {
  dictation: "I talk. It types. Neighbours worry.",
  coding_agent: "Writes the code. I type “continue”.",
  personal_agent: "Works the night shift. Never asks for a raise.",
  memory: "Remembers everything except why.",
};

/** Stamps by height from the floor: the higher the block, the less anyone should touch it. */
const STAMP = ["Load-bearing", "Still standing", "Wobbly", "Do not touch", "Pray"];

/** Rotation (deg) and sideways shift (px) per level from the bottom: gets worse with height. */
const TILT = [0.4, -1.1, 1.7, -2.3, 2.9, -3.4];
const SHIFT = [0, 16, -12, 26, -20, 32];

/** Escalating absurd stats, unlocked by tool count. Never about a person, only the pile. */
const LADDER: [number, string][] = [
  [1, "Tokens burned: some"],
  [3, "Tokens burned: yes"],
  [5, "Sleep: optional"],
  [7, "Context window: full"],
  [9, "Tabs open: all of them"],
  [12, "Subscriptions: concerning"],
  [15, "Agents supervising agents"],
  [18, "Touching grass: scheduled for Q3"],
  [22, "Load-bearing vibes: 100%"],
];

export function memeStickers(view: StackView, max: number): string[] {
  const n = itemCount(view);
  const cost = view.stats.cost_monthly_usd && max > 1 ? view.stats.cost_monthly_usd : 0;
  // Most absurd first; the burn rate (if known) sits right behind it.
  // A later rung replaces an earlier one with the same "Key:" (tokens burned: some -> yes).
  const rungs = LADDER.filter(([min]) => n >= min).map(([, s]) => s);
  const unique = rungs.filter((s, i) => !rungs.slice(i + 1).some((t) => t.split(":")[0] === s.split(":")[0] && s.includes(":")));
  const out = unique.slice(-(cost ? max - 1 : max)).reverse();
  if (n <= 2 && out.length < max) out.push("Room for more blocks: plenty");
  if (cost) out.splice(Math.min(1, out.length), 0, `Burn rate: $${cost}/mo`);
  return out;
}

export function memeHeadline(view: StackView): string {
  const n = itemCount(view);
  if (n <= 2) return "Minimalist. Suspiciously.";
  if (n <= 5) return "A modest little tower";
  if (n <= 10) return "It's getting tall";
  if (n <= 16) return "Do not remove any block";
  return "One prompt from collapse";
}

function stampFor(level: number, total: number): string {
  if (total === 1) return "Load-bearing";
  return STAMP[Math.min(STAMP.length - 1, Math.round(((level - 1) / Math.max(1, total - 1)) * (Math.min(total, STAMP.length) - 1)))]!;
}

function MemeChip({ chip, font, badge, maxChars }: { chip: Chip; font: number; badge: number; maxChars: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", background: "#fff", border: `3px ${chip.stale ? "dashed" : "solid"} ${INK}`, borderRadius: 999, padding: "3px 12px 3px 3px", marginRight: 8, marginBottom: 6, ...(chip.stale ? STALE_STYLE : {}) }}>
      <ToolBadge tool={chip.tool} name={chip.label} size={badge} radius={badge / 2} />
      <div style={{ display: "flex", marginLeft: 7, fontSize: font, fontFamily: BODY, fontWeight: 900, color: INK, whiteSpace: "nowrap" }}>{truncate(chip.label, maxChars)}</div>
      {chip.stale ? <div style={{ display: "flex", marginLeft: 6, fontSize: Math.max(10, Math.round(font * 0.65)), fontFamily: BODY, fontWeight: 700, color: INK, whiteSpace: "nowrap" }}>{`(${STALE_NOTE})`}</div> : null}
    </div>
  );
}

function MoreChip({ n, font }: { n: number; font: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", background: INK, color: SKY, borderRadius: 999, padding: "4px 12px", fontSize: font, fontFamily: BODY, fontWeight: 900, marginBottom: 6 }}>
      {`+${n} more`}
    </div>
  );
}

function Sticker({ text, i, size }: { text: string; i: number; size: number }) {
  const rot = [-3, 2.5, -1.5, 3.5][i % 4]!;
  return (
    <div style={{ display: "flex", background: i === 0 ? INK : "#fff", color: i === 0 ? SKY : INK, border: `3px solid ${INK}`, padding: "6px 12px", fontSize: size, fontFamily: BODY, fontWeight: 900, transform: `rotate(${rot}deg)`, marginRight: 12, marginBottom: 12, boxShadow: `4px 4px 0 ${INK}` }}>
      {text}
    </div>
  );
}

/** One Jenga block: wooden face, thick bottom edge, a stamp, a quip. */
function Block({ layer, total, width, font, badge, chipW, maxChips, showQuip, vertical }: {
  layer: Layer; total: number; width: number; font: number; badge: number; chipW: number; maxChips: number; showQuip: boolean; vertical?: boolean;
}) {
  const lvl = layer.level - 1;
  const fit = vertical ? capCount(layer.chips, maxChips) : fitRow(layer.chips, chipW, { font, badge, gap: 8, pad: 24, maxChars: 18, glyph: 0.66 });
  if (!vertical && fit.shown.length > maxChips) fit.hidden += fit.shown.splice(maxChips).length;
  const quip = QUIP[layer.key] ?? "Load-bearing. Probably.";
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width,
        ...(vertical ? { height: "100%" } : {}),
        background: WOOD,
        border: `4px solid ${INK}`,
        borderBottom: `${10 + 3 * (layer.rigs.length - 1)}px solid ${WOOD_EDGE}`,
        boxShadow: `0 4px 0 ${INK}`,
        borderRadius: 6,
        padding: vertical ? "14px 14px" : "10px 16px 8px",
        transform: `rotate(${TILT[lvl % TILT.length]! * (vertical ? 1.3 : 1)}deg) translate${vertical ? "Y" : "X"}(${SHIFT[lvl % SHIFT.length]! * (vertical ? 0.5 : 1)}px)`,
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", flexDirection: vertical ? "column" : "row", alignItems: vertical ? "flex-start" : "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", fontSize: vertical ? 26 : 30, fontFamily: FONT, textTransform: "uppercase", color: INK, lineHeight: 1 }}>{truncate(layer.label, vertical ? 14 : 22)}</div>
        <div style={{ display: "flex", fontSize: 13, fontFamily: BODY, fontWeight: 900, color: "#b3261e", border: "2px solid #b3261e", padding: "1px 6px", textTransform: "uppercase", transform: "rotate(-4deg)", marginTop: vertical ? 6 : 0 }}>
          {stampFor(layer.level, total)}
        </div>
      </div>
      {showQuip && <div style={{ display: "flex", fontSize: 14, fontFamily: BODY, color: "#5a3a10", marginTop: 3, marginBottom: 6 }}>{quip}</div>}
      <div style={{ display: "flex", flexDirection: vertical ? "column" : "row", flexWrap: vertical ? "nowrap" : "wrap", alignItems: "flex-start", marginTop: vertical ? 10 : 2 }}>
        {fit.shown.map((c) => (
          <MemeChip key={c.label} chip={c} font={font} badge={badge} maxChars={vertical ? Math.max(8, Math.floor((width - 70) / (font * 0.68))) : 18} />
        ))}
        {fit.hidden > 0 && <MoreChip n={fit.hidden} font={font - 2} />}
        {!layer.chips.length && <div style={{ display: "flex", fontSize: font, fontFamily: BODY, color: INK }}>{truncate(layer.meta.join(" + "), 40)}</div>}
      </div>
    </div>
  );
}

function Fallen({ ghost, font, maxNames }: { ghost: Ghost; font: number; maxNames: number }) {
  const shown = ghost.names.slice(0, maxNames);
  const rest = ghost.names.length - shown.length;
  return (
    <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.55)", border: `3px dashed ${INK}`, borderRadius: 6, padding: "6px 14px", transform: "rotate(-5deg)", opacity: 0.8 }}>
      <div style={{ display: "flex", fontSize: font, fontFamily: FONT, textTransform: "uppercase", marginRight: 10 }}>{`Fell off since ${ghost.from}:`}</div>
      <div style={{ display: "flex", fontSize: font - 2, fontFamily: BODY, fontWeight: 900, textDecoration: "line-through" }}>{truncate(shown.join(", ") + (rest > 0 ? ` +${rest}` : ""), 48)}</div>
    </div>
  );
}

function Floor({ width }: { width: number | string }) {
  return <div style={{ display: "flex", width, height: 8, background: INK, borderRadius: 4 }} />;
}

function Heading({ view, width, max, min }: { view: StackView; width: number; max: number; min: number }) {
  const name = fitText(view.owner.display_name.toUpperCase(), width, max, min, 0.55, 2);
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontSize: Math.round(name.size * 0.42), fontFamily: FONT, color: INK, textTransform: "uppercase", letterSpacing: 1 }}>The AI stack of</div>
      <div style={{ display: "flex", fontSize: name.size, fontFamily: FONT, color: INK, lineHeight: 0.95, marginTop: 2 }}>{name.text}</div>
      <div style={{ display: "flex", alignSelf: "flex-start", background: INK, color: SKY, fontSize: Math.max(18, Math.round(name.size * 0.36)), fontFamily: FONT, textTransform: "uppercase", padding: "4px 10px", marginTop: 10, transform: "rotate(-1.5deg)" }}>
        {memeHeadline(view)}
      </div>
    </div>
  );
}

function Footer({ view }: { view: StackView }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ display: "flex", fontSize: 14, fontFamily: BODY, color: INK, marginRight: 14 }}>{`as of ${view.as_of}${view.owner.unofficial ? " · unofficial" : ""}`}</div>
      <PoweredBy color={INK} size={14} />
    </div>
  );
}

// ---------- page ----------

function MemePage({ view, format }: RendererProps) {
  const layers = buildLayers(view);
  const ghost = buildGhost(view);
  const stickers = memeStickers(view, 4);
  return (
    <div style={frameStyle(format, { background: SKY, color: INK, padding: "56px 64px 44px", fontFamily: FONT })}>
      <Heading view={view} width={950} max={92} min={40} />
      <div style={{ display: "flex", flexWrap: "wrap", marginTop: 26 }}>
        {stickers.map((s, i) => <Sticker key={s} text={s} i={i} size={17} />)}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 30 }}>
        {layers.map((l) => (
          <div key={l.key} style={{ display: "flex", marginBottom: 8 }}>
            <Block layer={l} total={layers.length} width={820} font={17} badge={24} chipW={770} maxChips={8} showQuip />
          </div>
        ))}
        <Floor width={940} />
        {ghost && (
          <div style={{ display: "flex", marginTop: 18 }}>
            <Fallen ghost={ghost} font={18} maxNames={5} />
          </div>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 36 }}>
        <Footer view={view} />
      </div>
    </div>
  );
}

// ---------- og (1200x630) ----------

function MemeOg({ view, format }: RendererProps) {
  const layers = buildLayers(view);
  const ghost = buildGhost(view);
  const stickers = memeStickers(view, 3);
  const towerW = 640;
  const blockW = 560;
  const big = layers.length >= 4;
  return (
    <div style={frameStyle(format, { background: SKY, color: INK, padding: 44, fontFamily: FONT, flexDirection: "row" })}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 1200 - 88 - towerW - 24, marginRight: 24 }}>
        <Heading view={view} width={440} max={68} min={30} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          {stickers.map((s, i) => <Sticker key={s} text={s} i={i} size={16} />)}
        </div>
        <Footer view={view} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", width: towerW }}>
        {layers.map((l) => (
          <div key={l.key} style={{ display: "flex", marginBottom: 6 }}>
            <Block layer={l} total={layers.length} width={blockW} font={15} badge={20} chipW={blockW - 40} maxChips={big ? 4 : 6} showQuip={!big || !ghost} />
          </div>
        ))}
        <Floor width={towerW} />
        {ghost && (
          <div style={{ display: "flex", marginTop: 10 }}>
            <Fallen ghost={ghost} font={14} maxNames={3} />
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- banner (1500x500): blocks stood on end, side by side ----------

function MemeBanner({ view, format }: RendererProps) {
  const layers = buildLayers(view).slice().reverse(); // left = foundation, right = interface
  const ghost = buildGhost(view);
  const stickers = memeStickers(view, 2);
  const START = 520, PAD = 44;
  const avail = 1500 - START - PAD;
  const gap = 18;
  const w = Math.min(layers.length <= 2 ? 300 : 250, Math.floor((avail - gap * layers.length) / Math.max(1, layers.length)));
  return (
    <div style={frameStyle(format, { background: SKY, color: INK, padding: PAD, fontFamily: FONT, flexDirection: "row", position: "relative" })}>
      {/* Top-left only: the profile avatar covers the bottom-left of an X banner. */}
      <div style={{ display: "flex", flexDirection: "column", width: START - PAD - 30, marginRight: 30 }}>
        <Heading view={view} width={START - PAD - 40} max={56} min={26} />
        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 18 }}>
          {stickers.map((s, i) => <Sticker key={s} text={s} i={i} size={14} />)}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
        <div style={{ display: "flex", flexDirection: "row", alignItems: "flex-end", justifyContent: "center", height: 330 }}>
          {layers.map((l) => (
            <div key={l.key} style={{ display: "flex", height: "100%", marginLeft: gap }}>
              <Block layer={l} total={layers.length} width={w} font={14} badge={18} chipW={w} maxChips={5} showQuip={false} vertical />
            </div>
          ))}
        </div>
        <Floor width="100%" />
        <div style={{ display: "flex", justifyContent: ghost ? "space-between" : "flex-end", alignItems: "center", marginTop: 14 }}>
          {ghost && <Fallen ghost={ghost} font={13} maxNames={3} />}
          <Footer view={view} />
        </div>
      </div>
    </div>
  );
}

export function LayersMeme(props: RendererProps) {
  if (props.format === "og") return <MemeOg {...props} />;
  if (props.format === "banner") return <MemeBanner {...props} />;
  return <MemePage {...props} />;
}
