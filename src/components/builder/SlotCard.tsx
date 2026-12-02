"use client";
import type { FacetDef, Rig, SlotDef, Tool } from "@/core";
import type { PendingTool } from "./storage";
import { NOTE_MAX, isFacetVisible, newRig, setFacet } from "./model";
import { ToolFacet } from "./ToolFacet";
import s from "./builder.module.css";

const ROLE_LABEL: Record<Rig["role"], string> = { primary: "Primary", secondary: "Secondary", specific_tasks: "Specific tasks" };

function EnumFacet({ facet, rig, onChange }: { facet: FacetDef; rig: Rig; onChange: (r: Rig) => void }) {
  const v = rig.facets[facet.key];
  const multi = facet.type === "enum_multi";
  const selected = v && !Array.isArray(v) ? ("enums" in v ? v.enums : "enum" in v ? [v.enum] : []) : [];
  const toggle = (value: string) => {
    if (multi) {
      let next = selected.includes(value) ? selected.filter((x) => x !== value) : [...selected, value];
      // "None" is exclusive.
      if (value === "none" && next.includes("none")) next = ["none"];
      else next = next.filter((x) => x !== "none");
      onChange(setFacet(rig, facet.key, next.length ? { enums: next } : undefined));
    } else onChange(setFacet(rig, facet.key, selected[0] === value ? undefined : { enum: value }));
  };
  return (
    <div className={s.field}>
      <span className={s.label}>{facet.label} <span className={s.hint}>{multi ? "pick any" : "pick one"}</span></span>
      <div className={s.chips}>
        {facet.options?.map((o) => (
          <button key={o.value} type="button" className={s.chip} aria-pressed={selected.includes(o.value)} title={o.hint} onClick={() => toggle(o.value)}>
            {o.label}
            {o.hint && <span className={s.hint}>{o.hint}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

function TextFacet({ facet, rig, onChange }: { facet: FacetDef; rig: Rig; onChange: (r: Rig) => void }) {
  const v = rig.facets[facet.key];
  const text = v && !Array.isArray(v) && "text" in v ? v.text : "";
  return (
    <label className={s.field}>
      <span className={s.label}>{facet.label} <span className={s.hint}>optional</span></span>
      <input className={s.input} maxLength={80} placeholder={facet.placeholder} value={text}
        onChange={(e) => onChange(setFacet(rig, facet.key, e.target.value ? { text: e.target.value } : undefined))} />
    </label>
  );
}

function numOrNull(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function RigEditor({ slot, rig, index, tools, onChange, onRemove, onPending }: {
  slot: SlotDef; rig: Rig; index: number; tools: Tool[];
  onChange: (r: Rig) => void; onRemove?: () => void; onPending: (t: PendingTool) => void;
}) {
  const multiRig = slot.max_rigs > 1;
  return (
    <div className={index > 0 ? s.rig : undefined}>
      {multiRig && (
        <div className={s.rigHead}>
          <label className={s.inline}>
            <span className={s.label}>Role</span>
            <select className={s.select} style={{ width: "auto" }} value={rig.role} onChange={(e) => onChange({ ...rig, role: e.target.value as Rig["role"] })}>
              {slot.roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </label>
          {onRemove && <button type="button" className={s.linkBtn} onClick={onRemove}>Remove</button>}
        </div>
      )}
      {slot.facets.filter((f) => isFacetVisible(f, rig)).map((f) =>
        f.type === "tool_single" || f.type === "tool_multi" ? (
          <ToolFacet key={f.key} facet={f} rig={rig} allTools={tools} onChange={onChange} onPending={onPending} />
        ) : f.type === "text" ? (
          <TextFacet key={f.key} facet={f} rig={rig} onChange={onChange} />
        ) : (
          <EnumFacet key={f.key} facet={f} rig={rig} onChange={onChange} />
        ),
      )}
      <details className={s.details}>
        <summary>Weight, cost and note (optional)</summary>
        <div className={s.detailGrid}>
          {multiRig && (
            <label className={s.field}>
              <span className={s.label}>Share of use (%)</span>
              <input className={s.input} type="number" inputMode="numeric" min={0} max={100} value={rig.weight_pct ?? ""}
                onChange={(e) => onChange({ ...rig, weight_pct: numOrNull(e.target.value) })} />
            </label>
          )}
          <label className={s.field}>
            <span className={s.label}>Monthly cost (USD)</span>
            <input className={s.input} type="number" inputMode="decimal" min={0} step="any" value={rig.cost_monthly_usd ?? ""}
              onChange={(e) => onChange({ ...rig, cost_monthly_usd: numOrNull(e.target.value) })} />
          </label>
        </div>
        <label className={s.field}>
          <span className={s.label}>Note <span className={s.hint}>{`${(rig.note ?? "").length}/${NOTE_MAX}`}</span></span>
          <input className={s.input} maxLength={NOTE_MAX} placeholder="e.g. My default for side projects" value={rig.note ?? ""}
            onChange={(e) => onChange({ ...rig, note: e.target.value })} />
        </label>
      </details>
    </div>
  );
}

export function SlotCard({ slot, rigs, tools, error, onChange, onPending }: {
  slot: SlotDef; rigs: Rig[]; tools: Tool[]; error?: string;
  onChange: (rigs: Rig[]) => void; onPending: (t: PendingTool) => void;
}) {
  const skipped = rigs.length === 0;
  return (
    <section className={`${s.card} ${skipped ? s.skipped : ""}`} aria-label={slot.label}>
      <div className={s.cardHead}>
        <div>
          <h2 className={s.cardTitle}>{slot.label}</h2>
          <p className={s.desc}>{slot.description}</p>
        </div>
        {skipped ? (
          <button type="button" className="btn small" onClick={() => onChange([newRig(slot, [])])}>Add</button>
        ) : (
          <button type="button" className={s.linkBtn} onClick={() => onChange([])}>Skip this slot</button>
        )}
      </div>
      {rigs.map((rig, i) => (
        <RigEditor
          key={i}
          slot={slot}
          rig={rig}
          index={i}
          tools={tools}
          onChange={(r) => onChange(rigs.map((x, j) => (j === i ? r : x)))}
          onRemove={rigs.length > 1 ? () => onChange(rigs.filter((_, j) => j !== i)) : undefined}
          onPending={onPending}
        />
      ))}
      {!skipped && rigs.length < slot.max_rigs && (
        <button type="button" className={s.linkBtn} style={{ marginTop: 10 }} onClick={() => onChange([...rigs, newRig(slot, rigs)])}>
          {`+ Add another ${slot.label.toLowerCase()} setup (${rigs.length}/${slot.max_rigs})`}
        </button>
      )}
      {error && <p className={s.error} role="alert">{error}</p>}
    </section>
  );
}
