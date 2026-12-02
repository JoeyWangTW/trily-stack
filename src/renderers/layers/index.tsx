// WP-C1 owns this folder. STUB: replace both designs. Must stay Satori-compatible.
import type { Renderer, RendererProps } from "@/core/types";
import { brand } from "@/config/brand";
import { Col, PoweredBy, Row, ToolBadge, frameStyle, ownerLine, stackLink, toolParts } from "../shared";

function LayersTaste({ view, format }: RendererProps) {
  return (
    <div style={frameStyle(format, { background: "#fafaf7", color: "#111", padding: 48, fontFamily: "Georgia, serif" })}>
      <Col style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>{view.title}</div>
        <div style={{ display: "flex", fontSize: 20, color: "#666" }}>{`${ownerLine(view)} · as of ${view.as_of}`}</div>
      </Col>
      <Col style={{ flexGrow: 1 }}>
        {view.slots.map((slot) => (
          <Row key={slot.key} style={{ borderTop: "1px solid #ddd", padding: "12px 0" }}>
            <div style={{ display: "flex", width: 220, fontSize: 18, color: "#888", textTransform: "uppercase" }}>{slot.label}</div>
            <Row style={{ flexWrap: "wrap", flex: 1 }}>
              {slot.rigs.flatMap((r) => r.parts.filter((p) => p.tool)).map((p, i) => (
                <Row key={i} style={{ marginRight: 16, marginBottom: 6 }}>
                  <ToolBadge tool={p.tool} name={p.label} size={28} />
                  <div style={{ display: "flex", marginLeft: 8, fontSize: 22 }}>{p.label}</div>
                </Row>
              ))}
            </Row>
          </Row>
        ))}
      </Col>
      <PoweredBy />
    </div>
  );
}

function LayersMeme({ view, format }: RendererProps) {
  return (
    <div style={frameStyle(format, { background: "#ffe14d", color: "#000", padding: 40, fontFamily: "Impact, Arial Black, sans-serif" })}>
      <div style={{ display: "flex", fontSize: 64, textTransform: "uppercase", lineHeight: 1 }}>{`${view.owner.display_name}'s stack`}</div>
      <Col style={{ flexGrow: 1, marginTop: 16 }}>
        {view.slots.map((slot, i) => (
          <Row key={slot.key} style={{ background: i % 2 ? "#000" : "#fff", color: i % 2 ? "#fff" : "#000", padding: "10px 16px", marginBottom: 6, border: "4px solid #000" }}>
            <div style={{ display: "flex", fontSize: 26, width: 260 }}>{slot.label.toUpperCase()}</div>
            <div style={{ display: "flex", fontSize: 26 }}>{slot.rigs.flatMap((r) => r.parts.filter((p) => p.tool).map((p) => p.label)).join(" + ")}</div>
          </Row>
        ))}
      </Col>
      <PoweredBy color="#000" size={20} />
    </div>
  );
}

export const layers: Renderer = {
  id: "layers",
  name: "Layers",
  formats: ["page", "og", "banner"],
  components: { taste: LayersTaste, meme: LayersMeme },
  shareCopy: {
    taste: (v) => `My AI stack, layer by layer: ${toolParts(v).slice(0, 4).map((p) => p.label).join(", ")}. ${brand.poweredBy}\n${stackLink(v)}`,
    meme: (v) => `${toolParts(v).length} tools deep and still adding more. ${brand.poweredBy}\n${stackLink(v)}`,
  },
};
