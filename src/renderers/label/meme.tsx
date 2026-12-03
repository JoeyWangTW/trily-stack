// "AI Facts" — meme. A hazard-yellow warning label: loud type, a sticker, "Contains:" debate bait, fine print that roasts tools, never people.
import type { CSSProperties } from "react";
import type { PartView, RendererProps, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { Col, ItemLogo, PoweredBy, Row, STALE_NOTE, STALE_STYLE, frameStyle, isStalePart } from "../shared";
import {
  ROLE_MEME,
  clip,
  containsTools,
  ingredientParts,
  isCompiled,
  items,
  money,
  prettyDate,
  slotTools,
  stickerText,
  totalCost,
  warnings,
} from "./model";
import { ChartPart } from "./chart";
import { budgetGroups, fitGroups, ingredientTiles, logoGroups, methodLine, tileRowHeight, TileRow, type LogoLayout, type TileStyle } from "./logos";

const INK = "#0d0d0d";
const YELLOW = brand.colors.meme;
const RED = "#e5261f";
const BODY = "'Helvetica Neue', Helvetica, 'Nimbus Sans', Arial, sans-serif";
const HEAVY = { fontFamily: `'Arial Black', ${BODY}`, fontWeight: 900 } as const;

function T({ children, style }: { children: string; style?: CSSProperties }) {
  return <div style={{ display: "flex", whiteSpace: "nowrap", overflow: "hidden", ...style }}>{children}</div>;
}

function Hazard({ h = 26 }: { h?: number }) {
  return (
    <div
      style={{
        display: "flex",
        height: h,
        flexShrink: 0,
        backgroundImage: `repeating-linear-gradient(-45deg, ${INK} 0px, ${INK} 22px, ${YELLOW} 22px, ${YELLOW} 44px)`,
      }}
    />
  );
}

function Sticker({ view, size = 168, style }: { view: StackView; size?: number; style?: CSSProperties }) {
  const [a, b] = stickerText(view);
  return (
    <Col
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: size / 2,
        background: RED,
        border: `5px solid ${INK}`,
        color: "#fff",
        alignItems: "center",
        justifyContent: "center",
        transform: "rotate(12deg)",
        ...HEAVY,
        ...style,
      }}
    >
      <T style={{ fontSize: Math.round(size * 0.13) }}>{a}</T>
      <T style={{ fontSize: Math.round(size * (b.length > 8 ? 0.12 : 0.16)) }}>{b}</T>
    </Col>
  );
}

function Rule({ h = 2 }: { h?: number }) {
  return <div style={{ display: "flex", height: h, background: INK, flexShrink: 0 }} />;
}

/** Ingredients as little die-cut stickers: logo + shouty name, alternately tilted. Stale ones are faded with a dagger. */
function IngredientStickers({ view, max = 18 }: { view: StackView; max?: number }) {
  const parts = ingredientParts(view);
  const shown = parts.slice(0, max);
  const anyStale = shown.some(isStalePart);
  return (
    <Col style={{ marginTop: 16 }}>
      <Row>
        <T style={{ ...HEAVY, fontSize: 20, letterSpacing: 1 }}>INGREDIENTS</T>
        <T style={{ fontSize: 15, fontWeight: 700, marginLeft: 10 }}>{parts.length ? "(in order of vibes)" : "(pure vibes)"}</T>
      </Row>
      <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", marginTop: 8 }}>
        {shown.map((p, i) => (
          <Row
            key={p.label}
            style={{
              background: "#fff",
              border: `3px solid ${INK}`,
              borderRadius: 10,
              boxShadow: `3px 3px 0 ${INK}`,
              padding: "4px 10px 4px 5px",
              margin: "0 10px 10px 0",
              transform: `rotate(${i % 3 === 0 ? -2 : i % 3 === 1 ? 1.5 : 0}deg)`,
              ...(isStalePart(p) ? STALE_STYLE : {}),
            }}
          >
            <ItemLogo part={p} size={28} radius={7} />
            <T style={{ fontSize: 16, fontWeight: 900, marginLeft: 7, textTransform: "uppercase" }}>{`${clip(p.label, 22)}${isStalePart(p) ? "†" : ""}`}</T>
          </Row>
        ))}
        {parts.length > shown.length ? (
          <Row style={{ background: RED, color: "#fff", border: `3px solid ${INK}`, borderRadius: 10, padding: "4px 10px", margin: "0 10px 10px 0" }}>
            <T style={{ ...HEAVY, fontSize: 16 }}>{`+${parts.length - shown.length} MORE`}</T>
          </Row>
        ) : null}
      </div>
      {anyStale ? <T style={{ fontSize: 14, fontWeight: 700 }}>{`† ${STALE_NOTE.toUpperCase()}`}</T> : null}
    </Col>
  );
}

// ---------------- large-logo alternatives (lab) ----------------

/** Die-cut sticker around a logo: white, thick ink border, hard shadow. */
function stickerBox(logo: number, pad: number, border: number, shadow: number, radius: number): CSSProperties {
  const side = logo + pad * 2 + border * 2;
  return { width: side, height: side, background: "#fff", border: `${border}px solid ${INK}`, borderRadius: radius, boxShadow: `${shadow}px ${shadow}px 0 ${INK}` };
}
const tilt = (i: number) => [-3, 2, -1, 3, 0, -2][i % 6]!;
const NAME: CSSProperties = { fontWeight: 900, color: INK };

const SHEET_PAGE: TileStyle = { logo: 54, width: 80, nameSize: 12, upper: true, name: NAME, box: stickerBox(54, 5, 3, 3, 12) };
const SHEET_OG: TileStyle = { logo: 46, width: 74, nameSize: 11, upper: true, name: NAME, box: stickerBox(46, 4, 3, 3, 10) };
const SHEET_BANNER: TileStyle = { logo: 38, width: 58, nameSize: 11, lines: 1, upper: true, name: NAME, box: stickerBox(38, 4, 2, 2, 9) };
const GRID_PAGE: TileStyle = { logo: 76, width: 112, nameSize: 14, upper: true, name: { ...HEAVY, color: INK }, box: stickerBox(76, 8, 4, 4, 16) };
const GRID_OG: TileStyle = { logo: 60, width: 92, nameSize: 13, upper: true, name: { ...HEAVY, color: INK }, box: stickerBox(60, 6, 3, 4, 14) };
const GRID_BANNER: TileStyle = { logo: 48, width: 74, nameSize: 12, upper: true, name: { ...HEAVY, color: INK }, box: stickerBox(48, 5, 3, 3, 12) };
const MORE: CSSProperties = { background: RED, color: "#fff", ...HEAVY };


/** A: the sticker sheet beside the label: one block per category, every tool as a big die-cut sticker with its name. */
function StickerSheet({ view, width, t, height, cols = 1, style }: { view: StackView; width: number; t: TileStyle; height?: number; cols?: number; style?: CSSProperties }) {
  const pad = 14;
  const gap = 8;
  const colGap = 14;
  const colW = Math.floor((width - pad * 2 - 10 - colGap * (cols - 1)) / cols);
  const perRow = Math.max(1, Math.floor((colW + gap) / (t.width + gap)));
  const rowH = tileRowHeight(t, 10);
  const body = height ? height - 58 - pad * 2 - 10 : undefined;
  const all = logoGroups(view);
  const columns = Array.from({ length: cols }, (_, c) => fitGroups(all.filter((_, i) => i % cols === c), perRow, body, rowH, 32));
  const dropped = columns.reduce((n, c) => n + c.dropped, 0);
  const anyStale = columns.some((c) => c.groups.some((g) => g.shown.some(isStalePart)));
  const block = (g: ReturnType<typeof budgetGroups>[number], i: number) => (
    <Col key={g.key} style={{ marginTop: i ? 8 : 0, width: colW }}>
      <T style={{ ...HEAVY, fontSize: 15, color: RED, textTransform: "uppercase", marginBottom: 8 }}>{g.label}</T>
      {g.shown.length ? <TileRow parts={g.shown} hidden={g.hidden} t={t} gap={gap} rowGap={10} rotate={tilt} moreText={MORE} /> : null}
      {!g.tools.length && g.methods.length ? <div style={{ display: "flex", fontSize: 14, fontWeight: 800, lineHeight: 1.3, marginBottom: 8, textTransform: "uppercase" }}>{methodLine(g.methods, 3)}</div> : null}
    </Col>
  );
  return (
    <div data-logo-panel="a" style={{ display: "flex", flexDirection: "column", width, flexShrink: 0, ...style }}>
      <Row style={{ background: INK, color: YELLOW, padding: "8px 14px", justifyContent: "space-between" }}>
        <T style={{ ...HEAVY, fontSize: 24 }}>WHAT&apos;S INSIDE</T>
        <T style={{ ...HEAVY, fontSize: 24, color: RED }}>!</T>
      </Row>
      <Hazard h={12} />
      <Col style={{ background: "#fff", border: `5px solid ${INK}`, borderTop: "none", boxShadow: `10px 10px 0 ${INK}`, padding: pad, ...(body ? { height: body + pad * 2 + 5, overflow: "hidden" } : {}) }}>
        <Row style={{ alignItems: "flex-start" }}>
          {columns.map((c, ci) => (
            <Col key={ci} style={{ marginLeft: ci ? colGap : 0 }}>
              {c.groups.map(block)}
            </Col>
          ))}
        </Row>
        {dropped ? <T style={{ ...HEAVY, fontSize: 14, color: RED }}>{`+${dropped} MORE ${dropped === 1 ? "CATEGORY" : "CATEGORIES"}`}</T> : null}
        {anyStale ? <T style={{ fontSize: 12, fontWeight: 700 }}>{`† ${STALE_NOTE.toUpperCase()}`}</T> : null}
      </Col>
    </div>
  );
}

/** B: INGREDIENTS as chunky sticker tiles (big logo, name under), replacing the small sticker line. Methods follow as text. */
function StickerGrid({ view }: { view: StackView }) {
  const { tools, methods } = ingredientTiles(view);
  const anyStale = [...tools, ...methods].some(isStalePart);
  return (
    <div data-logo-panel="b" style={{ display: "flex", flexDirection: "column", marginTop: 18 }}>
      <Row style={{ marginBottom: 14 }}>
        <T style={{ ...HEAVY, fontSize: 26, letterSpacing: 1, background: INK, color: YELLOW, padding: "2px 12px" }}>INGREDIENTS</T>
        <T style={{ fontSize: 16, fontWeight: 700, marginLeft: 12 }}>{tools.length ? "(in order of vibes)" : "(pure vibes)"}</T>
      </Row>
      <TileRow parts={tools} t={GRID_PAGE} gap={14} rowGap={18} rotate={tilt} />
      {methods.length ? (
        <Row style={{ alignItems: "flex-start", fontSize: 16 }}>
          <T style={{ ...HEAVY, marginRight: 8 }}>ALSO IN THE MIX:</T>
          <div style={{ display: "flex", flexWrap: "wrap", fontWeight: 700, lineHeight: 1.3, textTransform: "uppercase" }}>{`${methodLine(methods, 12, 30)}.`}</div>
        </Row>
      ) : null}
      {anyStale ? <T style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }}>{`† ${STALE_NOTE.toUpperCase()}`}</T> : null}
    </div>
  );
}

/** B in fixed frames: `rows` rows of stickers in `width`; the overflow becomes a red "+N" sticker. */
function StickerStrip({ view, width, t, rows, gap = 10, rowGap = 10 }: { view: StackView; width: number; t: TileStyle; rows: number; gap?: number; rowGap?: number }) {
  const { tools } = ingredientTiles(view);
  const cap = Math.max(1, Math.floor((width + gap) / (t.width + gap))) * rows;
  const shown = tools.length > cap ? tools.slice(0, cap - 1) : tools;
  return (
    <div data-logo-panel="b" style={{ display: "flex", width }}>
      <TileRow parts={shown} hidden={tools.length - shown.length} t={t} gap={gap} rowGap={rowGap} rotate={tilt} moreText={MORE} />
    </div>
  );
}

/** A rig as a "+"-joined line of values, each tool with its logo inline. */
function RigLine({ parts, max, logo = 18 }: { parts: PartView[]; max: number; logo?: number }) {
  // "Shared across agents: Yes" reads as noise in a one-liner.
  const all = parts.filter((p) => p.facet !== "shared_across_agents");
  const shown = all.slice(0, max);
  return (
    <div style={{ display: "flex", fontSize: 22, lineHeight: 1.3, flexWrap: "wrap", alignItems: "center" }}>
      {shown.map((p, i) => (
        <ChartPart
          key={p.label}
          part={p}
          logo={logo}
          text={`${clip(p.label, 30)}${isStalePart(p) ? "†" : ""}${i < shown.length - 1 ? " +" : ""}`}
          style={{ marginRight: 7 }}
        />
      ))}
      {all.length > max ? <T>{`+${all.length - max}`}</T> : null}
    </div>
  );
}

function ownerTag(view: StackView): string {
  const name = clip(view.owner.display_name, 28);
  return view.owner.handle ? `${name} (@${clip(view.owner.handle, 18)})` : name;
}

function finePrintSource(view: StackView): string {
  return isCompiled(view) ? "Compiled from public posts. Not endorsed by the builder." : "Self-reported. Not evaluated by anyone.";
}

// ---------------- page ----------------

function MemePage({ view, logos }: { view: StackView; logos: LogoLayout }) {
  const cost = totalCost(view);
  const contains = containsTools(view, 6);
  const warn = warnings(view, 4);
  const a = logos === "a";
  const Wrap = a ? Row : Col;
  return (
    <div style={frameStyle("page", { background: YELLOW, color: INK, fontFamily: BODY, position: "relative" })}>
      <Hazard h={34} />
      <Wrap style={a ? { padding: "48px 40px 40px", position: "relative", alignItems: "flex-start" } : { padding: "48px 120px 40px", position: "relative" }}>
        <Col style={{ ...(a ? { flexGrow: 1, flexBasis: 0, minWidth: 0 } : {}), background: "#fff", border: `6px solid ${INK}`, boxShadow: `14px 14px 0 ${INK}`, padding: "22px 30px 26px" }}>
          <T style={{ ...HEAVY, fontSize: a ? 84 : 104, lineHeight: 1, letterSpacing: -2 }}>AI FACTS</T>
          <T style={{ fontSize: 20, fontWeight: 700, marginTop: 6, letterSpacing: 1 }}>NOT A SUBSTITUTE FOR SLEEP</T>
          <div style={{ display: "flex", height: 12 }} />
          <Rule h={3} />
          <Row style={{ justifyContent: "space-between", paddingTop: 8 }}>
            <T style={{ fontSize: 28, fontWeight: 900 }}>Serving size</T>
            <T style={{ fontSize: 28, fontWeight: 900 }}>1 builder, 40 open tabs</T>
          </Row>
          <Row style={{ justifyContent: "space-between", paddingBottom: 8 }}>
            <T style={{ fontSize: 22 }}>Servings per day</T>
            <T style={{ fontSize: 22 }}>Until rate limited</T>
          </Row>
          <Rule h={16} />
          {cost != null ? (
            <Col>
              <Row style={{ justifyContent: "space-between", alignItems: "flex-end", padding: "8px 0" }}>
                <T style={{ ...HEAVY, fontSize: 46, lineHeight: 1 }}>Burn rate</T>
                <T style={{ ...HEAVY, fontSize: 52, lineHeight: 1 }}>{`${money(cost)}/mo`}</T>
              </Row>
              <Rule h={8} />
            </Col>
          ) : null}
          <Row style={{ justifyContent: "flex-end", padding: "6px 0" }}>
            <T style={{ fontSize: 18, fontWeight: 900 }}>% Daily Vibes*</T>
          </Row>
          {view.slots.map((s) => (
            <Col key={s.key}>
              <Rule />
              <T style={{ ...HEAVY, fontSize: 26, paddingTop: 8, textTransform: "uppercase" }}>{s.label}</T>
              {s.rigs.map((r, i) => (
                <Row key={i} style={{ justifyContent: "space-between", padding: "5px 0 5px 24px", alignItems: "flex-start" }}>
                  <Col style={{ flexGrow: 1, minWidth: 0, marginRight: 16 }}>
                    <T style={{ fontSize: 18, fontWeight: 800, color: RED, letterSpacing: 1 }}>{ROLE_MEME[r.role].toUpperCase()}</T>
                    <RigLine parts={r.parts} max={8} logo={logos === "current" ? 18 : 0} />
                  </Col>
                  <T style={{ fontSize: 24, fontWeight: 900, flexShrink: 0 }}>{r.weight_pct != null ? `${r.weight_pct}%` : "VIBES"}</T>
                </Row>
              ))}
              <div style={{ display: "flex", height: 6 }} />
            </Col>
          ))}
          <Rule h={16} />

          <Col style={{ background: INK, color: YELLOW, padding: "14px 18px", marginTop: 16 }}>
            <div style={{ display: "flex", ...HEAVY, fontSize: 30, lineHeight: 1.25, flexWrap: "wrap" }}>
              {`CONTAINS: ${contains.shown.map((p) => clip(p.label, 26).toUpperCase()).join(", ")}${contains.hidden ? ` +${contains.hidden}` : ""}.`}
            </div>
            {contains.traces.length ? (
              <div style={{ display: "flex", fontSize: 18, marginTop: 6, color: "#fff", flexWrap: "wrap" }}>
                {`May contain traces of ${contains.traces
                  .slice(0, 6)
                  .map((p) => clip(p.label, 24))
                  .join(", ")}${contains.traces.length > 6 ? ` and ${contains.traces.length - 6} more` : ""}.`}
              </div>
            ) : null}
          </Col>

          <Col style={{ border: `4px solid ${RED}`, padding: "12px 16px", marginTop: 16 }}>
            <Row>
              <T style={{ background: RED, color: "#fff", ...HEAVY, fontSize: 22, padding: "2px 10px" }}>WARNING</T>
              <T style={{ fontSize: 16, fontWeight: 700, marginLeft: 12, color: RED }}>READ BEFORE PROMPTING</T>
            </Row>
            {warn.map((w) => (
              <Row key={w} style={{ alignItems: "flex-start", marginTop: 8 }}>
                <T style={{ fontSize: 19, fontWeight: 900, width: 20 }}>•</T>
                <div style={{ display: "flex", fontSize: 19, lineHeight: 1.3, flexGrow: 1 }}>{w}</div>
              </Row>
            ))}
          </Col>

          {logos === "current" ? <IngredientStickers view={view} /> : null}
          {logos === "b" ? <StickerGrid view={view} /> : null}

          <div style={{ display: "flex", fontSize: 15, lineHeight: 1.4, marginTop: logos === "b" ? 10 : 6, textTransform: "uppercase", flexWrap: "wrap" }}>
            {`* Daily Vibes based on a 2,000-token diet. ${finePrintSource(view)}`}
          </div>
        </Col>
        {a ? <StickerSheet view={view} width={300} t={SHEET_PAGE} style={{ marginLeft: 34, marginTop: 0 }} /> : null}
        <Sticker view={view} size={a ? 136 : 168} style={a ? { right: 330, top: 14 } : { right: 60, top: 18 }} />
      </Wrap>
      <Row style={{ justifyContent: "space-between", padding: a ? "0 40px 28px" : "0 120px 28px" }}>
        <T style={{ fontSize: 18, fontWeight: 800 }}>{`${ownerTag(view)} · ${prettyDate(view.as_of)}`}</T>
        <PoweredBy color={INK} size={18} />
      </Row>
      <Hazard h={34} />
    </div>
  );
}

// ---------------- og 1200x630 ----------------

/** A on og: one line per category (label, then its stickers), at most four categories. */
function OgSheet({ view }: { view: StackView }) {
  const all = logoGroups(view);
  const shown = all.slice(0, 4);
  const labelW = 124;
  const perRow = Math.floor((640 - labelW + 8) / (SHEET_OG.width + 8));
  const groups = budgetGroups(shown, shown.length, perRow);
  const anyStale = groups.some((g) => g.shown.some(isStalePart));
  return (
    <div data-logo-panel="a" style={{ display: "flex", flexDirection: "column", marginTop: 16 }}>
      {groups.map((g) => (
        <Row key={g.key} style={{ alignItems: "flex-start", marginBottom: 8 }}>
          <div style={{ display: "flex", width: labelW, flexShrink: 0, ...HEAVY, fontSize: 15, lineHeight: 1.1, color: RED, textTransform: "uppercase", paddingTop: 14, paddingRight: 10 }}>{g.label}</div>
          {g.shown.length ? (
            <TileRow parts={g.shown} hidden={g.hidden} t={SHEET_OG} gap={8} rowGap={0} rotate={tilt} moreText={MORE} />
          ) : (
            <div style={{ display: "flex", fontSize: 16, fontWeight: 800, paddingTop: 14, textTransform: "uppercase" }}>{methodLine(g.methods, 3, 18)}</div>
          )}
        </Row>
      ))}
      {all.length > shown.length || anyStale ? (
        <T style={{ fontSize: 13, fontWeight: 700 }}>
          {[all.length > shown.length ? `+${all.length - shown.length} MORE CATEGORIES` : "", anyStale ? `† ${STALE_NOTE.toUpperCase()}` : ""].filter(Boolean).join(" · ")}
        </T>
      ) : null}
    </div>
  );
}

function MemeOg({ view, logos }: { view: StackView; logos: LogoLayout }) {
  const contains = containsTools(view, 4);
  const cost = totalCost(view);
  const warn = warnings(view, 1)[0] ?? "";
  const big = contains.shown.length <= 3;
  const alt = logos !== "current";
  return (
    <div style={frameStyle("og", { background: YELLOW, color: INK, fontFamily: BODY, position: "relative" })}>
      <Hazard h={24} />
      <Row style={{ flexGrow: 1, padding: "28px 48px 0", alignItems: "flex-start" }}>
        <Col style={{ flexGrow: 1, minWidth: 0, marginRight: 32 }}>
          <Row>
            <T style={{ background: RED, color: "#fff", ...HEAVY, fontSize: 30, padding: "2px 14px" }}>WARNING</T>
          </Row>
          {alt ? <T style={{ ...HEAVY, fontSize: 40, lineHeight: 1.05, marginTop: 12 }}>THIS STACK CONTAINS:</T> : null}
          {logos === "a" ? <OgSheet view={view} /> : null}
          {logos === "b" ? (
            <div style={{ display: "flex", marginTop: 18 }}>
              <StickerStrip view={view} width={640} t={GRID_OG} rows={2} rowGap={14} />
            </div>
          ) : null}
          {alt ? null : <T style={{ ...HEAVY, fontSize: 58, lineHeight: 1.05, marginTop: 14 }}>THIS STACK</T>}
          {alt ? null : <T style={{ ...HEAVY, fontSize: 58, lineHeight: 1.05 }}>CONTAINS:</T>}
          {alt ? null : <Col style={{ marginTop: 14 }}>
            {contains.shown.map((p) => (
              <Row key={p.label} style={{ marginTop: big ? 10 : 6, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
                <ItemLogo part={p} size={big ? 46 : 38} radius={8} />
                <T style={{ ...HEAVY, fontSize: big ? 38 : 32, marginLeft: 14 }}>{clip(p.label, 20).toUpperCase()}</T>
              </Row>
            ))}
            {contains.hidden + contains.traces.length > 0 ? (
              <T style={{ fontSize: 22, fontWeight: 700, marginTop: 10 }}>{`+ traces of ${contains.hidden + contains.traces.length} more`}</T>
            ) : null}
          </Col>}
        </Col>

        <Col
          style={{
            width: 430,
            flexShrink: 0,
            background: "#fff",
            border: `5px solid ${INK}`,
            boxShadow: `10px 10px 0 ${INK}`,
            padding: "16px 22px",
            transform: "rotate(-2deg)",
            marginTop: 8,
          }}
        >
          <T style={{ ...HEAVY, fontSize: 58, lineHeight: 1, letterSpacing: -1 }}>AI FACTS</T>
          <div style={{ display: "flex", height: 8 }} />
          <Rule h={3} />
          <Row style={{ justifyContent: "space-between", padding: "6px 0" }}>
            <T style={{ fontSize: 22, fontWeight: 900 }}>Serving size</T>
            <T style={{ fontSize: 22, fontWeight: 900 }}>1 builder</T>
          </Row>
          <Rule h={12} />
          <Row style={{ justifyContent: "space-between", alignItems: "flex-end", padding: "8px 0" }}>
            <T style={{ ...HEAVY, fontSize: 30 }}>{cost != null ? "Burn rate" : items(view).noun.startsWith("tool") ? "Tools" : "Items"}</T>
            <T style={{ ...HEAVY, fontSize: 34 }}>{cost != null ? `${money(cost)}/mo` : String(items(view).n)}</T>
          </Row>
          <Rule h={6} />
          <Row style={{ justifyContent: "space-between", padding: "6px 0" }}>
            <T style={{ fontSize: 20 }}>Categories</T>
            <T style={{ fontSize: 20, fontWeight: 900 }}>{String(view.stats.filled_slots)}</T>
          </Row>
          <Rule />
          <Row style={{ justifyContent: "space-between", padding: "6px 0" }}>
            <T style={{ fontSize: 20 }}>Daily vibes</T>
            <T style={{ fontSize: 20, fontWeight: 900 }}>110%</T>
          </Row>
          <Rule />
          <div style={{ display: "flex", fontSize: 17, lineHeight: 1.3, marginTop: 10 }}>{warn}</div>
        </Col>
      </Row>
      <Sticker view={view} size={alt ? 112 : 132} style={alt ? { right: 26, top: 436 } : { left: 560, top: 410 }} />
      <Row style={{ justifyContent: "space-between", padding: "0 48px 22px" }}>
        <T style={{ fontSize: 20, fontWeight: 800 }}>{ownerTag(view)}</T>
        <PoweredBy color={INK} size={18} />
      </Row>
      <Hazard h={16} />
    </div>
  );
}

// ---------------- banner 1500x500 ----------------
// Avatar covers the bottom-left: left zone is only stripes + a small title; the payload sits center-right.

function MemeBanner({ view, logos }: { view: StackView; logos: LogoLayout }) {
  const slots = view.slots.slice(0, 4);
  const contains = containsTools(view, 4);
  const warn = warnings(view, 1)[0] ?? "";
  const perSlot = 4;
  const a = logos === "a";
  const inline = logos === "current";
  return (
    <div style={frameStyle("banner", { background: YELLOW, color: INK, fontFamily: BODY, position: "relative" })}>
      <Hazard h={22} />
      <Col style={{ position: "absolute", left: 48, top: 54, width: 400 }}>
        <T style={{ background: INK, color: YELLOW, ...HEAVY, fontSize: 30, padding: "4px 14px" }}>CAUTION</T>
        <T style={{ ...HEAVY, fontSize: 28, marginTop: 10 }}>AI STACK IN USE</T>
        <T style={{ fontSize: 17, fontWeight: 700, marginTop: 6 }}>{clip(ownerTag(view), 40)}</T>
      </Col>

      <Col
        style={{
          position: "absolute",
          left: 480,
          right: a ? 440 : 48,
          top: 52,
          bottom: 52,
          background: "#fff",
          border: `5px solid ${INK}`,
          boxShadow: `10px 10px 0 ${INK}`,
          padding: "14px 22px",
        }}
      >
        <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <T style={{ ...HEAVY, fontSize: 48, lineHeight: 1, letterSpacing: -1 }}>AI FACTS</T>
          <T style={{ fontSize: 18, fontWeight: 800, marginRight: a ? 0 : 110 }}>{a ? `${items(view).n} ${items(view).noun}` : `Serving size: 1 builder · ${items(view).n} ${items(view).noun}`}</T>
        </Row>
        <div style={{ display: "flex", height: 8 }} />
        <Rule h={10} />
        <Row style={{ alignItems: "stretch", flexGrow: 1, paddingTop: 10 }}>
          {slots.map((s, i) => {
            const tools = slotTools(s);
            const shown = tools.slice(0, perSlot);
            return (
              <Col key={s.key} style={{ flexGrow: 1, flexBasis: 0, minWidth: 0, marginLeft: i ? 12 : 0, border: `3px solid ${INK}`, padding: "8px 12px" }}>
                <T style={{ ...HEAVY, fontSize: a && slots.length >= 4 ? 14 : 17, textTransform: "uppercase" }}>{a && slots.length >= 4 ? clip(s.label, 11) : s.label}</T>
                {shown.map((p) => (
                  <Row key={p.label} style={{ marginTop: 8, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
                    {inline ? <ItemLogo part={p} size={26} radius={13} /> : null}
                    <T style={{ fontSize: 18, fontWeight: 700, marginLeft: inline ? 8 : 0 }}>
                      {`${clip(p.label, a ? (slots.length >= 4 ? 10 : slots.length === 3 ? 13 : 20) : slots.length >= 4 ? 14 : 22)}${!inline && isStalePart(p) ? "†" : ""}`}
                    </T>
                  </Row>
                ))}
                {tools.length > shown.length ? <T style={{ fontSize: 15, fontWeight: 700, marginTop: 6, color: RED }}>{`+${tools.length - shown.length} MORE`}</T> : null}
              </Col>
            );
          })}
        </Row>
        {logos === "b" ? (
          <Row style={{ marginTop: 10, alignItems: "flex-start" }}>
            <T style={{ ...HEAVY, fontSize: 19, width: 130, flexShrink: 0, paddingTop: 20 }}>CONTAINS:</T>
            <StickerStrip view={view} width={770} t={GRID_BANNER} rows={1} gap={10} rowGap={0} />
          </Row>
        ) : null}
        {logos === "current" ? <Row style={{ marginTop: 10, overflow: "hidden" }}>
          <T style={{ ...HEAVY, fontSize: 19 }}>CONTAINS:</T>
          {contains.shown.map((p) => (
            <Row key={p.label} style={{ marginLeft: 12, flexShrink: 0, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
              <ItemLogo part={p} size={20} radius={10} />
              <T style={{ ...HEAVY, fontSize: 19, marginLeft: 6 }}>{clip(p.label, 16).toUpperCase()}</T>
            </Row>
          ))}
        </Row> : null}
        <T style={{ fontSize: 15, marginTop: 4 }}>{clip(warn, 110)}</T>
      </Col>
      {a ? (
        <div style={{ display: "flex", position: "absolute", right: 40, top: 30 }}>
          <StickerSheet view={view} width={372} t={SHEET_BANNER} height={418} cols={2} />
        </div>
      ) : null}
      <Sticker view={view} size={a ? 104 : 118} style={a ? { left: 340, top: 190 } : { right: 20, top: 6 }} />
      <div style={{ display: "flex", position: "absolute", ...(a ? { left: 480, top: 22 } : { right: 160, top: 26 }) }}>
        <PoweredBy color={INK} size={15} />
      </div>
      <div style={{ display: "flex", position: "absolute", left: 0, right: 0, bottom: 0 }}>
        <div style={{ display: "flex", flexGrow: 1, flexDirection: "column" }}>
          <Hazard h={22} />
        </div>
      </div>
    </div>
  );
}

/** `logos` picks a large-logo alternative (lab only); without it this is the shipped label. */
export function LabelMeme({ view, format, logos = "current" }: RendererProps & { logos?: LogoLayout }) {
  if (format === "og") return <MemeOg view={view} logos={logos} />;
  if (format === "banner") return <MemeBanner view={view} logos={logos} />;
  return <MemePage view={view} logos={logos} />;
}
