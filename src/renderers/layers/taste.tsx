// Taste: a quiet physical stack. Monochrome slabs, thin type, greyscale marks, one accent.
import type { CSSProperties, ReactNode } from "react";
import type { RendererProps, StackView } from "@/core/types";
import { brand } from "@/config/brand";
import { PoweredBy, ROLE_LABEL, STALE_NOTE, STALE_STYLE, ToolBadge, frameStyle, itemsLabel } from "../shared";
import { allotRigs, buildGhost, buildLayers, fitRow, fitText, thickness, truncate, type Chip, type Ghost, type Layer } from "./model";

const INK = "#161616";
const MUTED = "#8a8882";
const FAINT = "#bdbbb4";
const PAPER = "#f5f4f0";
const FACE = "#ffffff";
const EDGE = "#e3e1db";
const LINE = "#dcdad3";
const ACCENT = brand.colors.accent;
const FONT = "'Helvetica Neue', Helvetica, Inter, Arial, sans-serif";
/** Glyph width estimate for the light weight used on chips. */
const GLYPH_THIN = 0.5;
const ROLE_SHORT: Record<string, string> = { primary: "Primary", secondary: "Second", specific_tasks: "Tasks" };

/** Mark: the tool's logo if we have one, else a thin outlined letter. */
function Mark({ chip, size }: { chip: Chip; size: number }) {
  if (chip.tool?.logo_url) return <ToolBadge tool={chip.tool} name={chip.label} size={size} radius={Math.round(size / 4)} />;
  const letter = (chip.label.trim()[0] ?? "?").toUpperCase();
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: size / 2,
        border: `1px solid ${INK}`,
        color: INK,
        fontSize: Math.round(size * 0.46),
        fontWeight: 400,
      }}
    >
      {letter}
    </div>
  );
}

function ChipView({ chip, font, badge, maxChars, style }: { chip: Chip; font: number; badge: number; maxChars: number; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", alignItems: "center", ...style, ...(chip.stale ? STALE_STYLE : {}) }}>
      <Mark chip={chip} size={badge} />
      <div style={{ display: "flex", marginLeft: 8, fontSize: font, fontWeight: 300, color: INK, whiteSpace: "nowrap" }}>{truncate(chip.label, maxChars)}</div>
      {chip.stale ? <div style={{ display: "flex", marginLeft: 6, fontSize: Math.max(10, Math.round(font * 0.6)), color: MUTED, letterSpacing: 0.5, whiteSpace: "nowrap" }}>{STALE_NOTE}</div> : null}
    </div>
  );
}

function More({ n, font }: { n: number; font: number }) {
  return <div style={{ display: "flex", fontSize: font, color: MUTED, fontWeight: 300 }}>{`+${n}`}</div>;
}

function Eyebrow({ text, color = MUTED, size = 12 }: { text: string; color?: string; size?: number }) {
  return <div style={{ display: "flex", fontSize: size, letterSpacing: size * 0.22, textTransform: "uppercase", color, fontWeight: 400 }}>{text}</div>;
}

/** A slab: white face over a darker front edge; edge depth carries the layer's thickness. */
function Slab({ layer, top, height, children, horizontal }: { layer: Layer; top: boolean; height?: number; children: ReactNode; horizontal?: boolean }) {
  const depth = Math.round(3 + 3 * thickness(layer));
  return (
    <div style={{ display: "flex", flexDirection: horizontal ? "row" : "column", ...(horizontal ? { height: "100%", width: "100%" } : {}) }}>
      <div
        style={{
          display: "flex",
          flexDirection: horizontal ? "column" : "row",
          alignItems: horizontal ? "stretch" : "center",
          background: FACE,
          border: `1px solid ${LINE}`,
          borderLeft: !horizontal && top ? `3px solid ${ACCENT}` : `1px solid ${LINE}`,
          borderTop: horizontal && top ? `3px solid ${ACCENT}` : `1px solid ${LINE}`,
          ...(height ? { height } : {}),
          ...(horizontal ? { flexGrow: 1 } : {}),
          boxSizing: "border-box",
        }}
      >
        {children}
      </div>
      <div style={{ display: "flex", background: EDGE, ...(horizontal ? { width: depth, marginTop: 4, marginBottom: -4 } : { height: depth, marginLeft: 4, marginRight: -4 }) }} />
    </div>
  );
}

function GhostSlab({ ghost, font, maxNames, horizontal }: { ghost: Ghost; font: number; maxNames: number; horizontal?: boolean }) {
  const shown = ghost.names.slice(0, maxNames);
  const hidden = ghost.names.length - shown.length;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: horizontal ? "column" : "row",
        alignItems: horizontal ? "flex-start" : "center",
        border: `1px dashed ${FAINT}`,
        padding: horizontal ? "16px 14px" : "10px 20px",
        color: FAINT,
        ...(horizontal ? { height: "100%", boxSizing: "border-box" } : {}),
      }}
    >
      <div style={{ display: "flex", fontSize: font - 3, letterSpacing: 2, textTransform: "uppercase", marginRight: horizontal ? 0 : 20, marginBottom: horizontal ? 10 : 0 }}>{`Removed since ${ghost.from}`}</div>
      <div style={{ display: "flex", flexDirection: horizontal ? "column" : "row", flexWrap: "wrap" }}>
        {shown.map((n) => (
          <div key={n} style={{ display: "flex", fontSize: font, fontWeight: 300, textDecoration: "line-through", marginRight: 16, marginBottom: horizontal ? 6 : 0 }}>
            {truncate(n, horizontal ? 16 : 26)}
          </div>
        ))}
        {hidden > 0 && <div style={{ display: "flex", fontSize: font }}>{`+${hidden}`}</div>}
      </div>
    </div>
  );
}

function rigCaption(layer: Layer): string | null {
  if (layer.rigs.length < 2) return null;
  const w = layer.rigs.map((r) => r.weight).filter((x): x is number => typeof x === "number");
  return w.length === layer.rigs.length ? `${layer.rigs.length} rigs · ${w.join(" / ")}%` : `${layer.rigs.length} rigs`;
}

function Title({ view, width, max, min }: { view: StackView; width: number; max: number; min: number }) {
  const name = fitText(view.owner.display_name, width, max, min, 0.5, 2);
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <Eyebrow text="AI stack" color={ACCENT} />
      <div style={{ display: "flex", fontSize: name.size, fontWeight: 200, lineHeight: 1.05, marginTop: 14, color: INK, letterSpacing: -0.5 }}>{name.text}</div>
      {view.owner.handle && <div style={{ display: "flex", fontSize: 16, color: MUTED, marginTop: 8, fontWeight: 300 }}>{`@${truncate(view.owner.handle, 28)}`}</div>}
      {view.owner.unofficial && <div style={{ display: "flex", fontSize: 12, color: FAINT, marginTop: 6, letterSpacing: 1 }}>Unofficial · compiled from public posts</div>}
    </div>
  );
}

function AsOf({ date }: { date: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", flexShrink: 0, whiteSpace: "nowrap" }}>
      <div style={{ display: "flex", width: 6, height: 6, borderRadius: 3, background: ACCENT, marginRight: 8 }} />
      <div style={{ display: "flex", fontSize: 13, color: MUTED, letterSpacing: 1 }}>{`as of ${date}`}</div>
    </div>
  );
}

// ---------- page (1080 wide) ----------

function PageLayer({ layer, top }: { layer: Layer; top: boolean }) {
  const multi = layer.rigs.length > 1;
  const fits = allotRigs(layer.rigs);
  const caption = rigCaption(layer);
  return (
    <Slab layer={layer} top={top}>
      <div style={{ display: "flex", flexDirection: "column", width: 230, flexShrink: 0, alignSelf: "stretch", justifyContent: "center", padding: "22px 0 22px 28px", borderRight: `1px solid ${LINE}` }}>
        <Eyebrow text={`L${layer.level} · ${layer.tier}`} size={11} />
        <div style={{ display: "flex", fontSize: 26, fontWeight: 300, marginTop: 6, color: INK }}>{layer.label}</div>
        {caption && <div style={{ display: "flex", fontSize: 13, color: MUTED, marginTop: 6 }}>{caption}</div>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, padding: "18px 28px", minWidth: 0 }}>
        {layer.rigs.map((rig, i) => {
          const fit = fits[i]!;
          if (!fit.shown.length && !fit.hidden) return null;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", padding: "7px 0", borderTop: i > 0 ? `1px solid ${PAPER}` : "none" }}>
              {multi && (
                <div style={{ display: "flex", flexDirection: "column", width: 110, flexShrink: 0 }}>
                  <div style={{ display: "flex", fontSize: 12, color: MUTED, letterSpacing: 1.5, textTransform: "uppercase" }}>{ROLE_LABEL[rig.role] ?? rig.role}</div>
                  {typeof rig.weight === "number" && (
                    <div style={{ display: "flex", width: 80, height: 2, background: PAPER, marginTop: 6 }}>
                      <div style={{ display: "flex", width: Math.max(4, (80 * rig.weight) / 100), height: 2, background: INK }} />
                    </div>
                  )}
                </div>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", flexGrow: 1, flexShrink: 1 }}>
                {fit.shown.map((c) => (
                  <ChipView key={c.label} chip={c} font={19} badge={26} maxChars={multi ? 22 : 30} style={{ marginRight: 22, marginTop: 4, marginBottom: 4 }} />
                ))}
                {fit.hidden > 0 && <More n={fit.hidden} font={17} />}
              </div>
            </div>
          );
        })}
        {layer.meta.length > 0 && (
          <div style={{ display: "flex", fontSize: 14, color: MUTED, marginTop: 6, fontWeight: 300 }}>{truncate(layer.meta.join(" · "), 90)}</div>
        )}
      </div>
    </Slab>
  );
}

function TastePage({ view, format }: RendererProps) {
  const layers = buildLayers(view);
  const ghost = buildGhost(view);
  return (
    <div style={frameStyle(format, { background: PAPER, color: INK, padding: "72px 72px 56px", fontFamily: FONT })}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 56 }}>
        <div style={{ display: "flex", marginRight: 32 }}>
          <Title view={view} width={680} max={64} min={30} />
        </div>
        <AsOf date={view.as_of} />
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {layers.map((l, i) => (
          <div key={l.key} style={{ display: "flex", flexDirection: "column", marginBottom: 14 }}>
            <PageLayer layer={l} top={i === 0} />
          </div>
        ))}
        {ghost && (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 6 }}>
            <GhostSlab ghost={ghost} font={16} maxNames={8} />
          </div>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 48, paddingTop: 20, borderTop: `1px solid ${LINE}` }}>
        <div style={{ display: "flex", fontSize: 13, color: MUTED, letterSpacing: 1 }}>{`${itemsLabel(view)} · ${layers.length} ${layers.length === 1 ? "layer" : "layers"}`}</div>
        <PoweredBy color={MUTED} size={13} />
      </div>
    </div>
  );
}

// ---------- og (1200x630) ----------

function TasteOg({ view, format }: RendererProps) {
  const layers = buildLayers(view);
  const ghost = buildGhost(view);
  const W = 1200, H = 630, PAD = 56, LEFT = 330, GAP = 44;
  const stackW = W - PAD * 2 - LEFT - GAP;
  const gapY = 10;
  const ghostH = ghost ? 46 : 0;
  const sum = layers.reduce((s, l) => s + thickness(l), 0);
  const avail = H - PAD * 2 - ghostH - (ghost ? gapY : 0) - layers.length * (gapY + 10);
  const unit = Math.min(104, avail / Math.max(1, sum));
  const labelW = 190;
  const chipW = stackW - labelW - 40;
  const chipOpts = { font: 17, badge: 24, gap: 20, maxChars: 20, glyph: GLYPH_THIN };
  return (
    <div style={frameStyle(format, { background: PAPER, color: INK, padding: PAD, fontFamily: FONT, flexDirection: "row" })}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: LEFT, marginRight: GAP }}>
        <Title view={view} width={LEFT} max={52} min={26} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <AsOf date={view.as_of} />
          <div style={{ display: "flex", marginTop: 10 }}>
            <PoweredBy color={MUTED} size={13} />
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: stackW }}>
        {layers.map((l, i) => {
          const h = Math.round(unit * thickness(l));
          const caption = rigCaption(l);
          // Thick layers get one row per rig (if they fit); thin ones flatten into a single row.
          const perRig = l.rigs.length > 1 && h >= l.rigs.length * 34 + 16;
          const rows = perRig ? l.rigs.map((r) => ({ role: r.role, fit: fitRow(r.chips, chipW - 92, chipOpts) })) : [{ role: null, fit: fitRow(l.chips, chipW, chipOpts) }];
          return (
            <div key={l.key} style={{ display: "flex", flexDirection: "column", marginBottom: gapY }}>
              <Slab layer={l} top={i === 0} height={h}>
                <div style={{ display: "flex", flexDirection: "column", width: labelW, paddingLeft: 20 }}>
                  <Eyebrow text={l.tier} size={10} />
                  <div style={{ display: "flex", fontSize: 20, fontWeight: 300, marginTop: 4 }}>{l.label}</div>
                  {caption && h > 70 && <div style={{ display: "flex", fontSize: 11, color: MUTED, marginTop: 4 }}>{caption}</div>}
                </div>
                <div style={{ display: "flex", flexDirection: "column", width: chipW, paddingRight: 20 }}>
                  {rows.map(({ role, fit }, ri) => (
                    <div key={ri} style={{ display: "flex", alignItems: "center", height: perRig ? 34 : undefined }}>
                      {role && <div style={{ display: "flex", width: 92, fontSize: 10, letterSpacing: 1.5, color: MUTED, textTransform: "uppercase" }}>{ROLE_SHORT[role] ?? role}</div>}
                      {fit.shown.map((c) => (
                        <ChipView key={c.label} chip={c} font={17} badge={24} maxChars={20} style={{ marginRight: 20 }} />
                      ))}
                      {fit.hidden > 0 && <More n={fit.hidden} font={15} />}
                    </div>
                  ))}
                  {!l.chips.length && <div style={{ display: "flex", fontSize: 15, color: MUTED, fontWeight: 300 }}>{truncate(l.meta.join(" · "), 48)}</div>}
                </div>
              </Slab>
            </div>
          );
        })}
        {ghost && <GhostSlab ghost={ghost} font={14} maxNames={4} />}
      </div>
    </div>
  );
}

// ---------- banner (1500x500): the stack turned on its side ----------

function TasteBanner({ view, format }: RendererProps) {
  const layers = buildLayers(view).slice().reverse(); // left = foundation, right = interface
  const ghost = buildGhost(view);
  const W = 1500, PAD = 56, START = 540;
  const bandsW = W - START - PAD - (ghost ? 170 : 0);
  const gap = 16;
  const sum = layers.reduce((s, l) => s + thickness(l), 0);
  const unit = (bandsW - gap * layers.length) / Math.max(1, sum);
  return (
    <div style={frameStyle(format, { background: PAPER, color: INK, padding: PAD, fontFamily: FONT, flexDirection: "row", position: "relative" })}>
      {/* Top-left only: the profile avatar covers the bottom-left of an X banner. */}
      <div style={{ display: "flex", flexDirection: "column", width: START - PAD - 40, marginRight: 40 }}>
        <Title view={view} width={START - PAD - 40} max={46} min={24} />
        <div style={{ display: "flex", marginTop: 18 }}>
          <AsOf date={view.as_of} />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "row", alignItems: "stretch", flexGrow: 1, height: 352 }}>
        {ghost && (
          <div style={{ display: "flex", width: 150, marginRight: 20 }}>
            <GhostSlab ghost={ghost} font={14} maxNames={5} horizontal />
          </div>
        )}
        {layers.map((l, i) => {
          const w = Math.min(340, Math.round(unit * thickness(l)) - 10);
          const maxChars = Math.max(8, Math.floor((w - 64) / (15 * GLYPH_THIN)));
          const n = l.chips.length > 6 ? 5 : 6;
          return (
            <div key={l.key} style={{ display: "flex", width: w + 10, flexShrink: 0, marginRight: gap }}>
              <Slab layer={l} top={i === layers.length - 1} horizontal>
                <div style={{ display: "flex", flexDirection: "column", padding: "16px 16px 10px" }}>
                  <Eyebrow text={`L${l.level} · ${l.tier}`} size={10} />
                  <div style={{ display: "flex", fontSize: 19, fontWeight: 300, marginTop: 4 }}>{truncate(l.label, Math.floor((w - 30) / 10))}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", padding: "4px 16px" }}>
                  {l.chips.slice(0, n).map((c) => (
                    <ChipView key={c.label} chip={c} font={15} badge={20} maxChars={maxChars} style={{ marginBottom: 9 }} />
                  ))}
                  {l.chips.length > n && <More n={l.chips.length - n} font={14} />}
                  {!l.chips.length && <div style={{ display: "flex", fontSize: 14, color: MUTED, fontWeight: 300 }}>{truncate(l.meta.join(" · "), 40)}</div>}
                </div>
              </Slab>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", position: "absolute", right: PAD, bottom: 34 }}>
        <PoweredBy color={MUTED} size={13} />
      </div>
    </div>
  );
}

export function LayersTaste(props: RendererProps) {
  if (props.format === "og") return <TasteOg {...props} />;
  if (props.format === "banner") return <TasteBanner {...props} />;
  return <TastePage {...props} />;
}
