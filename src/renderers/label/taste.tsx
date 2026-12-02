// "AI Facts" — taste. A faithful Nutrition Facts panel: one typeface, black on white, hairlines and slabs.
import type { CSSProperties } from "react";
import type { PartView, RendererProps, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { Col, ItemLogo, PoweredBy, Row, STALE_NOTE, STALE_STYLE, frameStyle, isStalePart } from "../shared";
import {
  ROLE_TASTE,
  clip,
  footnote,
  ingredientParts,
  items,
  money,
  prettyDate,
  slotBlocks,
  slotTools,
  slotWeight,
  slotCost,
  toolsByWeight,
  totalCost,
  fitLabels,
  type SlotBlock,
} from "./model";
import { ChartPart } from "./chart";

const INK = "#111";
const PAPER = "#f3f0e8";
const MUTED = "#5c5c5c";
const FONT = "'Helvetica Neue', Helvetica, 'Nimbus Sans', Arial, sans-serif";

function Rule({ h = 1, indent = 0, color = INK }: { h?: number; indent?: number; color?: string }) {
  return <div style={{ display: "flex", height: h, background: color, marginLeft: indent, flexShrink: 0 }} />;
}

function T({ children, style }: { children: string; style?: CSSProperties }) {
  return <div style={{ display: "flex", whiteSpace: "nowrap", overflow: "hidden", ...style }}>{children}</div>;
}

function ownerName(view: StackView, max = 40) {
  return clip(view.owner.display_name, max);
}

/** INGREDIENTS: a wrapped list of [logo + name] pairs, comma-separated like the real thing. Stale items are faded. */
function Ingredients({ parts, size, logo, max, gapY = 6 }: { parts: PartView[]; size: number; logo: number; max: number; gapY?: number }) {
  const anyStale = parts.some(isStalePart);
  return (
    <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", alignItems: "center", fontSize: size, lineHeight: 1.3 }}>
      <T style={{ fontWeight: 800, marginRight: 8, marginBottom: gapY }}>INGREDIENTS:</T>
      {parts.length === 0 ? <T style={{ marginBottom: gapY }}>None declared.</T> : null}
      {parts.map((p, i) => (
        <Row key={p.label} style={{ marginRight: 10, marginBottom: gapY, flexShrink: 0, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
          <ItemLogo part={p} size={logo} radius={Math.round(logo / 5)} />
          <T style={{ marginLeft: Math.round(logo / 4) }}>{`${clip(p.label, max)}${isStalePart(p) ? "†" : ""}${i < parts.length - 1 ? "," : "."}`}</T>
        </Row>
      ))}
      {anyStale ? <T style={{ color: MUTED, fontSize: Math.round(size * 0.85), marginBottom: gapY }}>{`† ${STALE_NOTE}`}</T> : null}
    </div>
  );
}

// ---------------- page ----------------

function SlotRows({ slot }: { slot: SlotBlock }) {
  const single = slot.rigs.length === 1;
  const lead = slot.rigs[0];
  return (
    <Col>
      <Rule />
      <Row style={{ justifyContent: "space-between", padding: "7px 0" }}>
        <Row>
          <T style={{ fontSize: 26, fontWeight: 800 }}>{slot.label}</T>
          {single && lead?.cost != null ? <T style={{ fontSize: 22, marginLeft: 12 }}>{`${money(lead.cost)}/mo`}</T> : null}
          {!single ? <T style={{ fontSize: 22, marginLeft: 12 }}>{`${slot.rigs.length} rigs`}</T> : null}
        </Row>
        {single && lead?.weight != null ? <T style={{ fontSize: 26, fontWeight: 800 }}>{`${lead.weight}%`}</T> : null}
      </Row>
      {slot.rigs.map((rig, i) => {
        const facetIndent = single ? 28 : 56;
        return (
          <Col key={i}>
            {!single ? (
              <Col>
                <Rule indent={28} />
                <Row style={{ justifyContent: "space-between", padding: "6px 0 6px 28px" }}>
                  <Row>
                    <T style={{ fontSize: 23, fontWeight: 700 }}>{ROLE_TASTE[rig.role]}</T>
                    {rig.cost != null ? <T style={{ fontSize: 21, marginLeft: 10 }}>{`${money(rig.cost)}/mo`}</T> : null}
                  </Row>
                  {rig.weight != null ? <T style={{ fontSize: 23, fontWeight: 800 }}>{`${rig.weight}%`}</T> : null}
                </Row>
              </Col>
            ) : null}
            {rig.facets.map((f) => (
              <Col key={f.facet}>
                <Rule indent={facetIndent} />
                <Row style={{ padding: `5px 0 5px ${facetIndent}px`, alignItems: "flex-start" }}>
                  <T style={{ fontSize: 21, width: 150, flexShrink: 0, color: INK, lineHeight: 1.3 }}>{f.label}</T>
                  <div style={{ display: "flex", fontSize: 21, fontWeight: 700, flexGrow: 1, minWidth: 0, flexWrap: "wrap", alignItems: "center", lineHeight: 1.3 }}>
                    {f.parts.map((p, i) => (
                      <ChartPart
                        key={p.label}
                        part={p}
                        logo={18}
                        text={`${clip(p.label, 34)}${isStalePart(p) ? "†" : ""}${i < f.parts.length - 1 ? "," : ""}`}
                        style={{ marginRight: 8 }}
                      />
                    ))}
                  </div>
                </Row>
              </Col>
            ))}
            {rig.hidden > 0 ? (
              <Col>
                <Rule indent={facetIndent} />
                <T style={{ fontSize: 20, padding: `5px 0 5px ${facetIndent}px`, color: MUTED }}>{`+${rig.hidden} more`}</T>
              </Col>
            ) : null}
          </Col>
        );
      })}
    </Col>
  );
}

function TastePage({ view }: { view: StackView }) {
  const slots = slotBlocks(view, 8);
  const cost = totalCost(view);
  return (
    <div style={frameStyle("page", { background: PAPER, color: INK, fontFamily: FONT, padding: "64px 0 48px", alignItems: "center" })}>
      <Col style={{ width: 720 }}>
        <Row style={{ justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 }}>
          <Col style={{ maxWidth: 480 }}>
            <T style={{ fontSize: 30, fontWeight: 800 }}>{ownerName(view, 30)}</T>
            {view.owner.handle ? <T style={{ fontSize: 20, color: MUTED }}>{`@${clip(view.owner.handle, 28)}`}</T> : null}
          </Col>
          <T style={{ fontSize: 18, color: MUTED }}>{`As of ${prettyDate(view.as_of)}`}</T>
        </Row>

        <Col style={{ background: "#fff", border: `3px solid ${INK}`, padding: "14px 20px 18px" }}>
          <T style={{ fontSize: 92, fontWeight: 900, letterSpacing: -3, lineHeight: 1 }}>AI Facts</T>
          <div style={{ display: "flex", marginTop: 8 }} />
          <Rule />
          <T style={{ fontSize: 23, marginTop: 8 }}>{`${view.stats.filled_slots} ${view.stats.filled_slots === 1 ? "category" : "categories"} per container`}</T>
          <Row style={{ justifyContent: "space-between", marginBottom: 6 }}>
            <T style={{ fontSize: 30, fontWeight: 900 }}>Serving size</T>
            <T style={{ fontSize: 30, fontWeight: 900 }}>1 builder</T>
          </Row>
          <Rule h={16} />
          {cost != null ? (
            <Col>
              <T style={{ fontSize: 17, fontWeight: 800, marginTop: 6 }}>Amount per month</T>
              <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
                <T style={{ fontSize: 54, fontWeight: 900, lineHeight: 1 }}>Calories</T>
                <T style={{ fontSize: 62, fontWeight: 900, lineHeight: 1 }}>{money(cost)}</T>
              </Row>
              <div style={{ display: "flex", height: 8 }} />
              <Rule h={8} />
            </Col>
          ) : null}
          <Row style={{ justifyContent: "flex-end", padding: "6px 0" }}>
            <T style={{ fontSize: 18, fontWeight: 800 }}>% Daily Value*</T>
          </Row>
          {slots.map((s) => (
            <SlotRows key={s.key} slot={s} />
          ))}
          <Rule h={16} />
          <Row style={{ justifyContent: "space-between", padding: "8px 0" }}>
            <T style={{ fontSize: 22 }}>{`${items(view).noun.replace(/^./, (c) => c.toUpperCase())} ${items(view).n}`}</T>
            <T style={{ fontSize: 22 }}>•</T>
            <T style={{ fontSize: 22 }}>{`Categories ${view.stats.filled_slots}`}</T>
            <T style={{ fontSize: 22 }}>•</T>
            <T style={{ fontSize: 22 }}>{`Rigs ${view.slots.reduce((n, s) => n + s.rigs.length, 0)}`}</T>
          </Row>
          <Rule h={8} />
          <div style={{ display: "flex", fontSize: 16, lineHeight: 1.4, marginTop: 8 }}>
            {`* The % Daily Value (DV) tells you how much of a builder's working day a rig gets. ${footnote(view)}`}
          </div>
        </Col>

        <div style={{ display: "flex", marginTop: 18 }}>
          <Ingredients parts={ingredientParts(view)} size={18} logo={24} max={32} />
        </div>

        <Row style={{ justifyContent: "space-between", marginTop: 28 }}>
          <PoweredBy color={INK} size={18} />
          <T style={{ fontSize: 16, color: MUTED }}>{brand.displayHost}</T>
        </Row>
      </Col>
    </div>
  );
}

// ---------------- og 1200x630 ----------------

/** One line of [logo + name] ingredients that fits the right column; the rest becomes "+N". */
function OgIngredients({ view }: { view: StackView }) {
  const fit = fitLabels(ingredientParts(view), 44, 16);
  return (
    <Row style={{ marginTop: 10, fontSize: 16, overflow: "hidden" }}>
      <T style={{ fontWeight: 800, marginRight: 8 }}>INGREDIENTS:</T>
      {fit.shown.length === 0 ? <T>None declared</T> : null}
      {fit.shown.map((p) => (
        <Row key={p.label} style={{ marginRight: 10, flexShrink: 0, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
          <ItemLogo part={p} size={20} radius={4} />
          <T style={{ marginLeft: 5 }}>{p.text}</T>
        </Row>
      ))}
      {fit.hidden > 0 ? <T style={{ color: MUTED }}>{`+${fit.hidden}`}</T> : null}
    </Row>
  );
}

/** A facts-row value list on one line: logo + name per tool, what doesn't fit becomes "+N". */
function OgChartValues({ parts }: { parts: PartView[] }) {
  const fit = fitLabels(parts, 26, 20);
  return (
    <Row style={{ fontSize: 22, fontWeight: 700, flexGrow: 1, minWidth: 0, overflow: "hidden" }}>
      {fit.shown.map((p, i) => (
        <ChartPart key={p.label} part={p} logo={22} text={`${p.text}${isStalePart(p) ? "†" : ""}${i < fit.shown.length - 1 ? "," : ""}`} style={{ marginRight: 8 }} />
      ))}
      {fit.hidden > 0 ? <T style={{ color: MUTED, fontWeight: 400 }}>{`+${fit.hidden}`}</T> : null}
    </Row>
  );
}

function TasteOg({ view }: { view: StackView }) {
  const cost = totalCost(view);
  const slots = view.slots.slice(0, 4);
  const dense = slots.length >= 4;
  const roomy = slots.length <= 2;
  return (
    <div style={frameStyle("og", { background: PAPER, color: INK, fontFamily: FONT, padding: 32 })}>
      <Row style={{ flexGrow: 1, background: "#fff", border: `4px solid ${INK}`, padding: "22px 28px", alignItems: "stretch" }}>
        <Col style={{ width: 380, flexShrink: 0 }}>
          <T style={{ fontSize: 90, fontWeight: 900, letterSpacing: -3, lineHeight: 1 }}>AI Facts</T>
          <div style={{ display: "flex", height: 10 }} />
          <Rule />
          <Row style={{ justifyContent: "space-between", padding: "8px 0" }}>
            <T style={{ fontSize: 26, fontWeight: 900 }}>Serving size</T>
            <T style={{ fontSize: 26, fontWeight: 900 }}>1 builder</T>
          </Row>
          <Rule h={14} />
          {cost != null ? (
            <Col>
              <T style={{ fontSize: 15, fontWeight: 800, marginTop: 6 }}>Amount per month</T>
              <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
                <T style={{ fontSize: 44, fontWeight: 900, lineHeight: 1 }}>Calories</T>
                <T style={{ fontSize: 50, fontWeight: 900, lineHeight: 1 }}>{money(cost)}</T>
              </Row>
              <div style={{ display: "flex", height: 8 }} />
              <Rule h={6} />
            </Col>
          ) : (
            <Col>
              <Row style={{ justifyContent: "space-between", alignItems: "flex-end", paddingTop: 6 }}>
                <T style={{ fontSize: 44, fontWeight: 900, lineHeight: 1 }}>{items(view).noun.startsWith("tool") ? "Tools" : "Items"}</T>
                <T style={{ fontSize: 50, fontWeight: 900, lineHeight: 1 }}>{String(items(view).n)}</T>
              </Row>
              <div style={{ display: "flex", height: 8 }} />
              <Rule h={6} />
            </Col>
          )}
          <Col style={{ marginTop: 16 }}>
            <T style={{ fontSize: 30, fontWeight: 800 }}>{ownerName(view, 22)}</T>
            <T style={{ fontSize: 20, color: MUTED, marginTop: 2 }}>
              {`${view.owner.handle ? `@${clip(view.owner.handle, 16)} · ` : ""}${prettyDate(view.as_of)}`}
            </T>
          </Col>
          <div style={{ display: "flex", flexGrow: 1 }} />
          <T style={{ fontSize: 15, color: MUTED }}>{clip(footnote(view), 52)}</T>
          <div style={{ display: "flex", marginTop: 6 }}>
            <PoweredBy color={INK} size={17} />
          </div>
        </Col>

        <div style={{ display: "flex", width: 8, background: INK, margin: "0 26px", flexShrink: 0 }} />

        <Col style={{ flexGrow: 1, minWidth: 0 }}>
          <Row style={{ justifyContent: "flex-end", paddingBottom: 6 }}>
            <T style={{ fontSize: 17, fontWeight: 800 }}>% Daily Value*</T>
          </Row>
          {roomy
            ? slotBlocks(view, 5).map((b) => {
                const src = view.slots.find((s) => s.key === b.key)!;
                const w = slotWeight(src);
                const c = slotCost(src);
                const lead = b.rigs[0];
                return (
                  <Col key={b.key}>
                    <Rule />
                    <Row style={{ justifyContent: "space-between", padding: "10px 0 6px" }}>
                      <Row>
                        <T style={{ fontSize: 32, fontWeight: 800 }}>{b.label}</T>
                        {c != null ? <T style={{ fontSize: 22, marginLeft: 12 }}>{`${money(c)}/mo`}</T> : null}
                      </Row>
                      {w != null ? <T style={{ fontSize: 32, fontWeight: 800 }}>{`${w}%`}</T> : null}
                    </Row>
                    {(lead?.facets ?? []).map((f) => (
                      <Col key={f.facet}>
                        <Rule indent={28} />
                        <Row style={{ padding: "7px 0 7px 28px" }}>
                          <T style={{ fontSize: 22, width: 150, flexShrink: 0 }}>{f.label}</T>
                          <OgChartValues parts={f.parts} />
                        </Row>
                      </Col>
                    ))}
                    {b.rigs.length > 1 ? (
                      <Col>
                        <Rule indent={28} />
                        <T style={{ fontSize: 20, color: MUTED, padding: "7px 0 7px 28px" }}>{`+${b.rigs.length - 1} more ${b.rigs.length === 2 ? "rig" : "rigs"}`}</T>
                      </Col>
                    ) : null}
                  </Col>
                );
              })
            : slots.map((s) => {
                const tools = slotTools(s);
                const fit = fitLabels(tools, dense ? 44 : 48, 20);
                const w = slotWeight(s);
                const c = slotCost(s);
                return (
                  <Col key={s.key} style={{ flexGrow: 1, justifyContent: "center" }}>
                    <Rule />
                    <Row style={{ justifyContent: "space-between", paddingTop: 8 }}>
                      <Row>
                        <T style={{ fontSize: 28, fontWeight: 800 }}>{s.label}</T>
                        {c != null ? <T style={{ fontSize: 20, marginLeft: 10 }}>{`${money(c)}/mo`}</T> : null}
                      </Row>
                      {w != null ? <T style={{ fontSize: 28, fontWeight: 800 }}>{`${w}%`}</T> : null}
                    </Row>
                    <Row style={{ paddingTop: 8, paddingBottom: 8, overflow: "hidden" }}>
                      {fit.shown.map((p) => (
                        <Row key={p.label} style={{ marginRight: 18, flexShrink: 0, ...(isStalePart(p) ? STALE_STYLE : {}) }}>
                          <ItemLogo part={p} size={dense ? 26 : 30} radius={4} />
                          <T style={{ fontSize: dense ? 21 : 23, marginLeft: 8 }}>{p.text}</T>
                        </Row>
                      ))}
                      {fit.hidden > 0 ? <T style={{ fontSize: 21, color: MUTED }}>{`+${fit.hidden}`}</T> : null}
                      {tools.length === 0 ? <T style={{ fontSize: 21, color: MUTED }}>Nothing listed</T> : null}
                    </Row>
                  </Col>
                );
              })}
          {roomy ? <div style={{ display: "flex", flexGrow: 1 }} /> : null}
          <Rule h={6} />
          <OgIngredients view={view} />
        </Col>
      </Row>
    </div>
  );
}

// ---------------- banner 1500x500 ----------------
// The avatar covers the bottom-left, so the left third stays quiet; the label sits center-right and is cropped by the bottom edge.

function TasteBanner({ view }: { view: StackView }) {
  const cost = totalCost(view);
  const slots = view.slots.slice(0, 4);
  const perSlot = 4;
  return (
    <div style={frameStyle("banner", { background: PAPER, color: INK, fontFamily: FONT, position: "relative" })}>
      <Col style={{ position: "absolute", left: 56, top: 52, width: 380 }}>
        <T style={{ fontSize: 34, fontWeight: 800 }}>{ownerName(view, 22)}</T>
        <T style={{ fontSize: 18, color: MUTED, marginTop: 4 }}>{`Stack as of ${prettyDate(view.as_of)}`}</T>
        <div style={{ display: "flex", fontSize: 15, color: MUTED, marginTop: 10, lineHeight: 1.35, maxWidth: 360 }}>{footnote(view)}</div>
      </Col>
      <div style={{ display: "flex", position: "absolute", right: 48, top: 16 }}>
        <PoweredBy color={MUTED} size={16} />
      </div>

      <Col
        style={{
          position: "absolute",
          left: 500,
          right: 48,
          top: 48,
          height: 480,
          background: "#fff",
          border: `4px solid ${INK}`,
          borderBottom: "none",
          padding: "14px 24px 0",
        }}
      >
        <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <T style={{ fontSize: 64, fontWeight: 900, letterSpacing: -2, lineHeight: 1 }}>AI Facts</T>
          <Row style={{ alignItems: "flex-end" }}>
            <Col style={{ alignItems: "flex-end", marginRight: 28 }}>
              <T style={{ fontSize: 15, fontWeight: 800 }}>Serving size</T>
              <T style={{ fontSize: 24, fontWeight: 900 }}>1 builder</T>
            </Col>
            <Col style={{ alignItems: "flex-end" }}>
              <T style={{ fontSize: 15, fontWeight: 800 }}>{cost != null ? "Calories / mo" : items(view).noun.startsWith("tool") ? "Tools" : "Items"}</T>
              <T style={{ fontSize: 24, fontWeight: 900 }}>{cost != null ? money(cost) : String(items(view).n)}</T>
            </Col>
          </Row>
        </Row>
        <div style={{ display: "flex", height: 10 }} />
        <Rule h={12} />
        <Row style={{ alignItems: "stretch", flexGrow: 1 }}>
          {slots.map((s, i) => {
            const tools = slotTools(s);
            const shown = tools.slice(0, perSlot);
            const w = slotWeight(s);
            return (
              <Row key={s.key} style={{ flexGrow: 1, flexBasis: 0, minWidth: 0, alignItems: "stretch" }}>
                {i > 0 ? <div style={{ display: "flex", width: 1, background: INK, flexShrink: 0 }} /> : null}
                <Col style={{ flexGrow: 1, minWidth: 0, padding: i > 0 ? "10px 0 0 16px" : "10px 16px 0 0" }}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <T style={{ fontSize: 22, fontWeight: 800 }}>{clip(s.label, slots.length >= 4 ? 15 : 28)}</T>
                    {w != null && slots.length < 3 ? <T style={{ fontSize: 22, fontWeight: 800, marginLeft: 8 }}>{`${w}%`}</T> : null}
                  </Row>
                  <div style={{ display: "flex", height: 8 }} />
                  <Rule />
                  {shown.map((p) => (
                    <Col key={p.label}>
                      <Row style={{ padding: "8px 0", ...(isStalePart(p) ? STALE_STYLE : {}) }}>
                        <ItemLogo part={p} size={28} radius={4} />
                        <T style={{ fontSize: 19, marginLeft: 10, fontWeight: 600 }}>{clip(p.label, slots.length >= 4 ? 14 : 24)}</T>
                      </Row>
                      <Rule color="#d6d3cc" />
                    </Col>
                  ))}
                  {tools.length > shown.length ? <T style={{ fontSize: 17, color: MUTED, paddingTop: 8 }}>{`+${tools.length - shown.length} more`}</T> : null}
                </Col>
              </Row>
            );
          })}
        </Row>
      </Col>
    </div>
  );
}

export function LabelTaste({ view, format }: RendererProps) {
  if (format === "og") return <TasteOg view={view} />;
  if (format === "banner") return <TasteBanner view={view} />;
  return <TastePage view={view} />;
}

/** Short share line for taste. */
export function tasteHeadline(view: StackView): string {
  const top = toolsByWeight(view)
    .slice(0, 3)
    .map((t) => t.part.label);
  return top.join(", ");
}
