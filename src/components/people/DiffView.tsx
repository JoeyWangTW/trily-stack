import type { StackView } from "@/core/types";

type Changes = NonNullable<StackView["changes_since_previous"]>;

const pill = (bg: string, color: string) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  padding: "3px 9px",
  borderRadius: 999,
  fontSize: 13,
  background: bg,
  color,
});

/** Added / removed / replaced tools vs the previous snapshot (from diffSnapshots via the view). */
export function DiffView({ changes }: { changes?: Changes }) {
  if (!changes) return <span style={{ fontSize: 13, color: "#777" }}>First snapshot on record.</span>;
  const empty = !changes.added.length && !changes.removed.length && !changes.replaced.length;
  if (empty) return <span style={{ fontSize: 13, color: "#777" }}>No tool changes.</span>;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {changes.replaced.map((r) => (
        <span key={`r-${r.from}-${r.to}`} style={pill("#fff4d6", "#6b4e00")}>
          <s style={{ opacity: 0.7 }}>{r.from}</s>
          <span>→</span>
          <strong>{r.to}</strong>
        </span>
      ))}
      {changes.added.map((a) => (
        <span key={`a-${a}`} style={pill("#e3f6e8", "#11632f")}>{`+ ${a}`}</span>
      ))}
      {changes.removed.map((r) => (
        <span key={`d-${r}`} style={pill("#fde8e8", "#8a1f1f")}>{`− ${r}`}</span>
      ))}
    </div>
  );
}
