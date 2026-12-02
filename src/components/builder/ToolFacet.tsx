"use client";
import { useId, useState } from "react";
import type { FacetDef, Rig, Tool, ToolRef } from "@/core";
import type { PendingTool } from "./storage";
import { maxTools, refsOf, sameRef, searchTools, setFacet, toggleRef, toolsFor } from "./model";
import s from "./builder.module.css";

const POPULAR = 6;

function TrendBadge({ trend }: { trend: Tool["trend"] }) {
  if (trend === "rising") return <span className={`${s.badge} ${s.rising}`} title="Rising">↑ rising</span>;
  if (trend === "declining") return <span className={`${s.badge} ${s.declining}`} title="Declining">↓ declining</span>;
  return null;
}

/** Chips for popular tools, a searchable picker for the rest, and a free-text "Other". */
export function ToolFacet({
  facet,
  rig,
  allTools,
  onChange,
  onPending,
}: {
  facet: FacetDef;
  rig: Rig;
  allTools: Tool[];
  onChange: (rig: Rig) => void;
  onPending: (t: PendingTool) => void;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [other, setOther] = useState<null | { name: string; url: string }>(null);
  const options = toolsFor(allTools, facet);
  const refs = refsOf(rig, facet.key);
  const max = maxTools(facet);
  const full = max !== 1 && refs.length >= max;
  const nameOf = (r: ToolRef) => (r.tool ? (allTools.find((t) => t.id === r.tool)?.name ?? r.tool) : r.custom_name!);
  const isOn = (t: Tool) => refs.some((r) => r.tool === t.id);
  const toggle = (ref: ToolRef) => onChange(toggleRef(rig, facet, ref));
  const popular = options.slice(0, POPULAR);
  // Selected tools beyond the popular set still show as chips so they can be toggled off.
  const chips = [...popular, ...options.filter((t) => isOn(t) && !popular.includes(t))];
  const results = searchTools(options, query).filter((t) => !chips.includes(t));

  const updateRef = (i: number, patch: Partial<ToolRef>) =>
    onChange(setFacet(rig, facet.key, refs.map((r, j) => (j === i ? { ...r, ...patch } : r))));

  const addOther = () => {
    if (!other) return;
    const name = other.name.trim().slice(0, 60);
    if (!name) return;
    const known = options.find((t) => t.name.toLowerCase() === name.toLowerCase());
    const ref: ToolRef = known ? { tool: known.id } : { custom_name: name };
    if (!refs.some((r) => sameRef(r, ref))) toggle(ref);
    if (!known) onPending({ name, ...(other.url.trim() ? { url: other.url.trim() } : {}) });
    setOther(null);
  };

  return (
    <div className={s.field}>
      <span className={s.label} id={`${id}-l`}>
        {facet.label} <span className={s.hint}>{max === 1 ? "pick one" : max === Infinity ? "pick any" : `up to ${max}`}</span>
      </span>
      <div className={s.chips} role="group" aria-labelledby={`${id}-l`}>
        {chips.map((t) => (
          <button key={t.id} type="button" className={s.chip} aria-pressed={isOn(t)} disabled={!isOn(t) && full} onClick={() => toggle({ tool: t.id })}>
            {t.name}
            <TrendBadge trend={t.trend} />
          </button>
        ))}
        {refs.filter((r) => r.custom_name).map((r) => (
          <button key={`c-${r.custom_name}`} type="button" className={s.chip} aria-pressed onClick={() => toggle(r)}>
            {r.custom_name} <span className={s.hint}>other</span>
          </button>
        ))}
        {facet.allow_custom && !other && (
          <button type="button" className={s.chip} disabled={full} onClick={() => setOther({ name: "", url: "" })}>
            + Other
          </button>
        )}
      </div>

      {options.length > POPULAR && (
        <div className={s.picker}>
          <input
            className={s.input}
            type="search"
            placeholder={`Search all ${options.length} options…`}
            aria-label={`Search ${facet.label}`}
            value={query}
            disabled={full}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
          {open && results.length > 0 && (
            <div className={s.results} role="listbox">
              {results.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="option"
                  aria-selected={isOn(t)}
                  className={s.result}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { toggle({ tool: t.id }); setQuery(""); setOpen(false); }}
                >
                  <span>{t.name}</span>
                  <TrendBadge trend={t.trend} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {other && (
        <div className={s.inline} style={{ marginTop: 8 }}>
          <input className={s.input} autoFocus placeholder="Tool name" maxLength={60} value={other.name}
            onChange={(e) => setOther({ ...other, name: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOther(); } }} />
          <input className={s.input} type="url" placeholder="https://… (optional)" value={other.url}
            onChange={(e) => setOther({ ...other, url: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOther(); } }} />
          <button type="button" className="btn small" onClick={addOther}>Add</button>
          <button type="button" className="btn secondary small" onClick={() => setOther(null)}>Cancel</button>
        </div>
      )}

      {facet.version_free_text && refs.length > 0 && (
        <div className={s.selected}>
          {refs.map((r, i) => (
            <div key={i} className={s.selRow}>
              <span className={s.selName}>{nameOf(r)}</span>
              <input
                className={`${s.input} ${s.versionInput}`}
                placeholder={facet.placeholder ?? "version"}
                aria-label={`${nameOf(r)} version`}
                maxLength={24}
                value={r.version ?? ""}
                onChange={(e) => updateRef(i, { version: e.target.value || undefined })}
              />
              <span className={s.hint}>version (optional)</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
