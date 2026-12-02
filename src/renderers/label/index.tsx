// WP-C2 owns this folder. STUB: replace both designs. Must stay Satori-compatible.
import type { Renderer, RendererProps } from "@/core/types";
import { brand } from "@/config/brand";
import { Col, PoweredBy, ROLE_LABEL, Row, frameStyle, ownerLine, stackLink, toolParts } from "../shared";

function LabelTaste({ view, format }: RendererProps) {
  return (
    <div style={frameStyle(format, { background: "#fff", color: "#000", padding: 40, fontFamily: "Helvetica, Arial, sans-serif" })}>
      <Col style={{ border: "3px solid #000", padding: 20, flexGrow: 1 }}>
        <div style={{ display: "flex", fontSize: 48, fontWeight: 900 }}>AI Stack Facts</div>
        <div style={{ display: "flex", fontSize: 18, borderBottom: "10px solid #000", paddingBottom: 8 }}>{`${ownerLine(view)} · ${view.as_of}`}</div>
        {view.slots.map((slot) => (
          <Col key={slot.key} style={{ borderBottom: "1px solid #000", padding: "6px 0" }}>
            <div style={{ display: "flex", fontSize: 22, fontWeight: 700 }}>{slot.label}</div>
            {slot.rigs.map((rig, i) => (
              <Row key={i} style={{ justifyContent: "space-between", fontSize: 18 }}>
                <div style={{ display: "flex" }}>{rig.parts.map((p) => p.label).join(" · ")}</div>
                <div style={{ display: "flex" }}>{rig.weight_pct != null ? `${rig.weight_pct}%` : ROLE_LABEL[rig.role]}</div>
              </Row>
            ))}
          </Col>
        ))}
        <div style={{ display: "flex", fontSize: 16, marginTop: 8 }}>{`Tools: ${view.stats.tool_count} · Slots: ${view.stats.filled_slots}`}</div>
      </Col>
      <PoweredBy color="#000" />
    </div>
  );
}

function LabelMeme({ view, format }: RendererProps) {
  return (
    <div style={frameStyle(format, { background: "#111", color: "#ffe14d", padding: 40, fontFamily: "Courier New, monospace" })}>
      <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>⚠ WARNING: CONTAINS AGENTS</div>
      <Col style={{ flexGrow: 1, marginTop: 16 }}>
        {toolParts(view).map((p) => (
          <div key={p.label} style={{ display: "flex", fontSize: 24 }}>{`- ${p.label.toUpperCase()}`}</div>
        ))}
      </Col>
      <PoweredBy color="#ffe14d" />
    </div>
  );
}

export const label: Renderer = {
  id: "label",
  name: "Label",
  formats: ["page", "og", "banner"],
  components: { taste: LabelTaste, meme: LabelMeme },
  shareCopy: {
    taste: (v) => `AI Stack Facts for ${v.owner.display_name}: ${v.stats.tool_count} tools across ${v.stats.filled_slots} categories. ${brand.poweredBy}\n${stackLink(v)}`,
    meme: (v) => `Warning label for my workflow: ${toolParts(v).slice(0, 3).map((p) => p.label).join(", ")}. ${brand.poweredBy}\n${stackLink(v)}`,
  },
};
