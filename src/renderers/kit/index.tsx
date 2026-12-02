// WP-C3 owns this folder. STUB: replace both designs. Must stay Satori-compatible.
import type { Renderer, RendererProps } from "@/core/types";
import { brand } from "@/config/brand";
import { Col, PoweredBy, Row, ToolBadge, frameStyle, ownerLine, stackLink, toolParts } from "../shared";

function KitTaste({ view, format }: RendererProps) {
  return (
    <div style={frameStyle(format, { background: "#0f1115", color: "#f5f5f5", padding: 48, fontFamily: "Helvetica, Arial, sans-serif" })}>
      <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>{view.title}</div>
      <div style={{ display: "flex", fontSize: 18, color: "#9aa", marginBottom: 24 }}>{ownerLine(view)}</div>
      <Row style={{ flexWrap: "wrap", flexGrow: 1, alignItems: "flex-start", alignContent: "flex-start" }}>
        {toolParts(view).map((p) => (
          <Col key={p.label} style={{ alignItems: "center", width: 150, marginRight: 16, marginBottom: 16 }}>
            <ToolBadge tool={p.tool} name={p.label} size={72} />
            <div style={{ display: "flex", fontSize: 16, marginTop: 8, textAlign: "center" }}>{p.label}</div>
          </Col>
        ))}
      </Row>
      <PoweredBy color="#9aa" />
    </div>
  );
}

function KitMeme({ view, format }: RendererProps) {
  return (
    <div style={frameStyle(format, { background: "#fff", color: "#000", padding: 32, fontFamily: "Arial, sans-serif" })}>
      <div style={{ display: "flex", fontSize: 48, fontWeight: 900 }}>{`${view.owner.display_name} starter pack`}</div>
      <Row style={{ flexWrap: "wrap", flexGrow: 1, alignItems: "flex-start", alignContent: "flex-start", marginTop: 16 }}>
        {toolParts(view).map((p) => (
          <Col key={p.label} style={{ alignItems: "center", width: 180, padding: 8, margin: 6, border: "2px solid #000" }}>
            <ToolBadge tool={p.tool} name={p.label} size={88} radius={0} />
            <div style={{ display: "flex", fontSize: 18, fontWeight: 700, marginTop: 6, textAlign: "center" }}>{p.label}</div>
          </Col>
        ))}
      </Row>
      <PoweredBy color="#000" />
    </div>
  );
}

export const kit: Renderer = {
  id: "kit",
  name: "Kit",
  formats: ["page", "og", "banner"],
  components: { taste: KitTaste, meme: KitMeme },
  shareCopy: {
    taste: (v) => `My AI kit as of ${v.as_of}: ${toolParts(v).slice(0, 5).map((p) => p.label).join(", ")}. ${brand.poweredBy}\n${stackLink(v)}`,
    meme: (v) => `${v.owner.display_name} starter pack, now in stock. ${brand.poweredBy}\n${stackLink(v)}`,
  },
};
