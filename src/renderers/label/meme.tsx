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

/** A rig as a "+"-joined line of values, each tool with its logo inline. */
function RigLine({ parts, max }: { parts: PartView[]; max: number }) {
  // "Shared across agents: Yes" reads as noise in a one-liner.
  const all = parts.filter((p) => p.facet !== "shared_across_agents");
  const shown = all.slice(0, max);
  return (
    <div style={{ display: "flex", fontSize: 22, lineHeight: 1.3, flexWrap: "wrap", alignItems: "center" }}>
      {shown.map((p, i) => (
        <ChartPart
          key={p.label}
          part={p}
          logo={18}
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

function MemePage({ view }: { view: StackView }) {
  const cost = totalCost(view);
  const contains = containsTools(view, 6);
  const warn = warnings(view, 4);
  return (
    <div style={frameStyle("page", { background: YELLOW, color: INK, fontFamily: BODY, position: "relative" })}>
      <Hazard h={34} />
      <Col style={{ padding: "48px 120px 40px", position: "relative" }}>
        <Col style={{ background: "#fff", border: `6px solid ${INK}`, boxShadow: `14px 14px 0 ${INK}`, padding: "22px 30px 26px" }}>
          <T style={{ ...HEAVY, fontSize: 104, lineHeight: 1, letterSpacing: -2 }}>AI FACTS</T>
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
                    <RigLine parts={r.parts} max={8} />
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

          <IngredientStickers view={view} />

          <div style={{ display: "flex", fontSize: 15, lineHeight: 1.4, marginTop: 6, textTransform: "uppercase", flexWrap: "wrap" }}>
            {`* Daily Vibes based on a 2,000-token diet. ${finePrintSource(view)}`}
          </div>
        </Col>
        <Sticker view={view} style={{ right: 60, top: 18 }} />
      </Col>
      <Row style={{ justifyContent: "space-between", padding: "0 120px 28px" }}>
        <T style={{ fontSize: 18, fontWeight: 800 }}>{`${ownerTag(view)} · ${prettyDate(view.as_of)}`}</T>
        <PoweredBy color={INK} size={18} />
      </Row>
      <Hazard h={34} />
    </div>
  );
}

// ---------------- og 1200x630 ----------------

function MemeOg({ view }: { view: StackView }) {
  const contains = containsTools(view, 4);
  const cost = totalCost(view);
  const warn = warnings(view, 1)[0] ?? "";
  const big = contains.shown.length <= 3;
  return (
    <div style={frameStyle("og", { background: YELLOW, color: INK, fontFamily: BODY, position: "relative" })}>
      <Hazard h={24} />
      <Row style={{ flexGrow: 1, padding: "28px 48px 0", alignItems: "flex-start" }}>
        <Col style={{ flexGrow: 1, minWidth: 0, marginRight: 32 }}>
          <Row>
            <T style={{ background: RED, color: "#fff", ...HEAVY, fontSize: 30, padding: "2px 14px" }}>WARNING</T>
          </Row>
          <T style={{ ...HEAVY, fontSize: 58, lineHeight: 1.05, marginTop: 14 }}>THIS STACK</T>
          <T style={{ ...HEAVY, fontSize: 58, lineHeight: 1.05 }}>CONTAINS:</T>
          <Col style={{ marginTop: 14 }}>
            {contains.shown.map((p) => (
              <Row key={p.label} style={{ marginTop: big ? 10 : 6, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
                <ItemLogo part={p} size={big ? 46 : 38} radius={8} />
                <T style={{ ...HEAVY, fontSize: big ? 38 : 32, marginLeft: 14 }}>{clip(p.label, 20).toUpperCase()}</T>
              </Row>
            ))}
            {contains.hidden + contains.traces.length > 0 ? (
              <T style={{ fontSize: 22, fontWeight: 700, marginTop: 10 }}>{`+ traces of ${contains.hidden + contains.traces.length} more`}</T>
            ) : null}
          </Col>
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
      <Sticker view={view} size={132} style={{ left: 560, top: 410 }} />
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

function MemeBanner({ view }: { view: StackView }) {
  const slots = view.slots.slice(0, 4);
  const contains = containsTools(view, 4);
  const warn = warnings(view, 1)[0] ?? "";
  const perSlot = 4;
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
          right: 48,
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
          <T style={{ fontSize: 18, fontWeight: 800, marginRight: 110 }}>{`Serving size: 1 builder · ${items(view).n} ${items(view).noun}`}</T>
        </Row>
        <div style={{ display: "flex", height: 8 }} />
        <Rule h={10} />
        <Row style={{ alignItems: "stretch", flexGrow: 1, paddingTop: 10 }}>
          {slots.map((s, i) => {
            const tools = slotTools(s);
            const shown = tools.slice(0, perSlot);
            return (
              <Col key={s.key} style={{ flexGrow: 1, flexBasis: 0, minWidth: 0, marginLeft: i ? 12 : 0, border: `3px solid ${INK}`, padding: "8px 12px" }}>
                <T style={{ ...HEAVY, fontSize: 17, textTransform: "uppercase" }}>{s.label}</T>
                {shown.map((p) => (
                  <Row key={p.label} style={{ marginTop: 8, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
                    <ItemLogo part={p} size={26} radius={13} />
                    <T style={{ fontSize: 18, fontWeight: 700, marginLeft: 8 }}>{clip(p.label, slots.length >= 4 ? 14 : 22)}</T>
                  </Row>
                ))}
                {tools.length > shown.length ? <T style={{ fontSize: 15, fontWeight: 700, marginTop: 6, color: RED }}>{`+${tools.length - shown.length} MORE`}</T> : null}
              </Col>
            );
          })}
        </Row>
        <Row style={{ marginTop: 10, overflow: "hidden" }}>
          <T style={{ ...HEAVY, fontSize: 19 }}>CONTAINS:</T>
          {contains.shown.map((p) => (
            <Row key={p.label} style={{ marginLeft: 12, flexShrink: 0, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
              <ItemLogo part={p} size={20} radius={10} />
              <T style={{ ...HEAVY, fontSize: 19, marginLeft: 6 }}>{clip(p.label, 16).toUpperCase()}</T>
            </Row>
          ))}
        </Row>
        <T style={{ fontSize: 15, marginTop: 4 }}>{clip(warn, 110)}</T>
      </Col>
      <Sticker view={view} size={118} style={{ right: 20, top: 6 }} />
      <div style={{ display: "flex", position: "absolute", right: 160, top: 26 }}>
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

export function LabelMeme({ view, format }: RendererProps) {
  if (format === "og") return <MemeOg view={view} />;
  if (format === "banner") return <MemeBanner view={view} />;
  return <MemePage view={view} />;
}
