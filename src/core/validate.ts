// Validate a StackDoc against the slot registry and tool index (beyond the zod shape).
import type { SlotRegistry, ToolIndex } from "./registry";
import type { StackDoc } from "./schema";

export interface Issue {
  path: string;
  message: string;
}

export function validateDoc(doc: StackDoc, registry: SlotRegistry, tools: ToolIndex): Issue[] {
  const issues: Issue[] = [];
  for (const snap of doc.snapshots) {
    const seen = new Set<string>();
    for (const [ei, entry] of snap.entries.entries()) {
      const at = `${snap.id}.entries[${ei}]`;
      const slot = registry.byKey.get(entry.slot);
      if (!slot) {
        issues.push({ path: at, message: `unknown slot ${entry.slot}` });
        continue;
      }
      if (seen.has(entry.slot)) issues.push({ path: at, message: `duplicate slot ${entry.slot}` });
      seen.add(entry.slot);
      if (entry.rigs.length > slot.max_rigs) issues.push({ path: at, message: `too many rigs (max ${slot.max_rigs})` });
      if (entry.carried_forward && !entry.last_confirmed) issues.push({ path: at, message: "carried_forward requires last_confirmed" });
      if (snap.source_kind === "curated" && !entry.confidence) issues.push({ path: at, message: "curated entries need confidence" });
      for (const [ri, rig] of entry.rigs.entries()) {
        const rp = `${at}.rigs[${ri}]`;
        if (!slot.roles.includes(rig.role)) issues.push({ path: rp, message: `role ${rig.role} not allowed in ${slot.key}` });
        const filled = Object.keys(rig.facets);
        if (filled.length === 0) issues.push({ path: rp, message: "rig has no facets" });
        for (const def of slot.facets) {
          const v = rig.facets[def.key];
          if (def.required && v === undefined) issues.push({ path: rp, message: `missing required facet ${def.key}` });
          if (v === undefined) continue;
          const fp = `${rp}.${def.key}`;
          if (def.show_when) {
            const gate = rig.facets[def.show_when.facet];
            const gv = gate && "enum" in gate ? gate.enum : undefined;
            if (!gv || !def.show_when.in.includes(gv)) issues.push({ path: fp, message: `only allowed when ${def.show_when.facet} in ${def.show_when.in.join("|")}` });
          }
          if (def.type === "tool_single" || def.type === "tool_multi") {
            if (!Array.isArray(v)) { issues.push({ path: fp, message: "expected tool list" }); continue; }
            const max = def.type === "tool_single" ? 1 : (def.max ?? Infinity);
            if (v.length > max) issues.push({ path: fp, message: `max ${max} tools` });
            for (const ref of v) {
              if (ref.custom_name && !def.allow_custom) issues.push({ path: fp, message: "custom tools not allowed" });
              if (ref.version && !def.version_free_text) issues.push({ path: fp, message: "version not allowed" });
              if (ref.tool) {
                const t = tools.get(ref.tool);
                if (!t) issues.push({ path: fp, message: `unknown tool ${ref.tool}` });
                else if (def.tool_kinds && !t.kinds.some((k) => def.tool_kinds!.includes(k)))
                  issues.push({ path: fp, message: `tool ${ref.tool} kind not allowed` });
              }
            }
          } else if (def.type === "enum_single") {
            if (Array.isArray(v) || !("enum" in v)) { issues.push({ path: fp, message: "expected {enum}" }); continue; }
            if (!def.options?.some((o) => o.value === v.enum)) issues.push({ path: fp, message: `bad option ${v.enum}` });
          } else if (def.type === "enum_multi") {
            if (Array.isArray(v) || !("enums" in v)) { issues.push({ path: fp, message: "expected {enums}" }); continue; }
            for (const e of v.enums) if (!def.options?.some((o) => o.value === e)) issues.push({ path: fp, message: `bad option ${e}` });
            if (def.max && v.enums.length > def.max) issues.push({ path: fp, message: `max ${def.max}` });
          } else if (def.type === "text") {
            if (Array.isArray(v) || !("text" in v)) issues.push({ path: fp, message: "expected {text}" });
          }
        }
        for (const k of filled) if (!slot.facets.some((f) => f.key === k)) issues.push({ path: rp, message: `unknown facet ${k}` });
      }
    }
  }
  return issues;
}

/** Entries carried forward whose last confirmation is older than 12 months should be greyed out. */
export function isStale(entry: { carried_forward?: boolean; last_confirmed?: string }, asOf: string): boolean {
  if (!entry.carried_forward || !entry.last_confirmed) return false;
  const cutoff = new Date(`${asOf}T00:00:00Z`);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - 12);
  return new Date(`${entry.last_confirmed}T00:00:00Z`) < cutoff;
}
