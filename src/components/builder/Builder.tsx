"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import { brand } from "@/config/brand";
import type { Rig, SlotRegistry, StackDoc, StackView, ToolIndex, Tone, VariantId } from "@/core";
import { decodeShareHash, getPeople, getSlotDefs, getTools, newAnonStackDoc, shareUrl, viewOf } from "@/data";
import {
  NAME_MAX, currentEntries, handleError, hasErrors, normalizeDoc, normalizeHandle, remixCopy, setSlotRigs, slotStatuses, validateForSave, type FormErrors,
} from "./model";
import { deleteLocalStack, getLocalStack, listLocalStacks, siteOrigin, upsertLocalStack, type LocalStack, type PendingTool } from "./storage";
import { SlotCard } from "./SlotCard";
import { RenderedStack, VariantPicker } from "./RenderPreview";
import { HandleLine, XAvatar } from "./XAvatar";
import s from "./builder.module.css";

const today = () => new Date().toISOString().slice(0, 10);

interface Initial {
  doc: StackDoc;
  pending: PendingTool[];
  source: "new" | "edit" | "remix";
}

/** Blank stack with every slot open, so popular chips are one tap away. */
function blankDoc(): StackDoc {
  let doc = newAnonStackDoc(today());
  for (const slot of getSlotDefs()) doc = setSlotRigs(doc, slot.key, [{ role: slot.roles[0]!, facets: {} }]);
  return doc;
}

function readInitial(): Initial {
  const from = new URLSearchParams(window.location.search).get("from");
  if (from) {
    const local = getLocalStack(from);
    if (local) return { doc: local.doc, pending: local.pending_tools, source: "edit" };
  }
  const shared = decodeShareHash(window.location.hash);
  if (shared) return { doc: remixCopy(shared, today()), pending: [], source: "remix" };
  return { doc: blankDoc(), pending: [], source: "new" };
}

const noop = () => () => {};

/** Registry + tool index built from the public data API (UI never imports seed modules). */
function useRegistry() {
  return useMemo(() => {
    const slots = [...getSlotDefs()].sort((a, b) => a.order - b.order);
    const tools = getTools();
    return {
      slots: { slots, byKey: new Map(slots.map((x) => [x.key, x])) } satisfies SlotRegistry,
      toolList: tools,
      toolIndex: new Map(tools.map((t) => [t.id, t])) satisfies ToolIndex,
    };
  }, []);
}

/** The builder needs window (localStorage, URL); render it client-side only. */
export function BuilderLoader() {
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  if (!isClient) return <p className="muted">Loading builder…</p>;
  return <Builder initial={readInitial()} />;
}

function Builder({ initial }: { initial: Initial }) {
  const reg = useRegistry();
  const slots = reg.slots.slots;
  const tools = reg.toolList;
  const people = useMemo(() => getPeople(), []);
  const [doc, setDoc] = useState<StackDoc>(initial.doc);
  const [pending, setPending] = useState<PendingTool[]>(initial.pending);
  const [errors, setErrors] = useState<FormErrors | null>(null);
  const [saved, setSaved] = useState<{ url: string; id: string } | null>(null);
  const [mine, setMine] = useState<LocalStack[]>(() => listLocalStacks());
  const [copied, setCopied] = useState(false);

  const owner = doc.stack.owner.type === "anon" ? doc.stack.owner : { display_name: "", handle: "" };
  const entries = currentEntries(doc);
  const normalized = useMemo(() => normalizeDoc(doc, reg.slots), [doc, reg]);
  const view: StackView | null = useMemo(() => {
    try {
      return viewOf(normalized);
    } catch {
      return null;
    }
  }, [normalized]);
  const liveHandleError = handleError(owner.handle ?? "", people);

  const update = (next: StackDoc) => {
    setDoc(next);
    setSaved(null);
    if (errors) setErrors(validateForSave(normalizeDoc(next, reg.slots), reg.slots, reg.toolIndex, people));
  };
  const setOwner = (patch: { display_name?: string; handle?: string }) =>
    update({ ...doc, stack: { ...doc.stack, owner: { type: "anon", display_name: owner.display_name, handle: owner.handle, ...patch } } });
  const setRigs = (slot: string, rigs: Rig[]) => update(setSlotRigs(doc, slot, rigs));
  const pick = (v: VariantId, t: Tone) => update({ ...doc, stack: { ...doc.stack, default_variant: v, default_tone: t } });

  const save = () => {
    const e = validateForSave(normalized, reg.slots, reg.toolIndex, people);
    setErrors(e);
    if (hasErrors(e)) return;
    const customNames = new Set(
      currentEntries(normalized).flatMap((en) => en.rigs.flatMap((r) => Object.values(r.facets).flatMap((v) => (Array.isArray(v) ? v.map((x) => x.custom_name?.toLowerCase()) : [])))),
    );
    const keep = pending.filter((p, i) => customNames.has(p.name.toLowerCase()) && pending.findIndex((q) => q.name.toLowerCase() === p.name.toLowerCase()) === i);
    const entry = upsertLocalStack(normalized, keep);
    setPending(keep);
    setMine(listLocalStacks());
    setSaved({ id: entry.id, url: shareUrl(entry.doc, siteOrigin()) });
    window.history.replaceState(null, "", `${window.location.pathname}?from=${encodeURIComponent(entry.id)}`);
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the URL stays selectable in the input */
    }
  };

  const statuses = useMemo(() => slotStatuses(doc, reg.slots, reg.toolIndex, people), [doc, reg, people]);
  const ready = slots.filter((x) => statuses[x.key] === "ready").length;
  const attention = slots.filter((x) => statuses[x.key] === "attention");
  const shownHandle = liveHandleError ? "" : normalizeHandle(owner.handle ?? "");

  return (
    <div>
      <h1 style={{ margin: "0 0 4px" }}>{initial.source === "edit" ? "Edit your AI stack" : initial.source === "remix" ? "Remix this AI stack" : brand.ctaBuild}</h1>
      <p className="muted" style={{ marginTop: 0 }}>No login. Tap what you use, skip what you don&apos;t, then save and share.</p>

      <div className={s.layout}>
        <div className={s.form}>
          <section className={s.card} aria-label="About you">
            <h2 className={s.cardTitle}>You</h2>
            <label className={s.field}>
              <span className={s.label}>Display name <span className={s.hint}>required</span></span>
              <input className={s.input} required maxLength={NAME_MAX} autoComplete="nickname" placeholder="e.g. Ada" value={owner.display_name ?? ""}
                onChange={(e) => setOwner({ display_name: e.target.value })} />
              {errors?.name && <span className={s.error} role="alert">{errors.name}</span>}
            </label>
            <label className={s.field}>
              <span className={s.label}>X handle <span className={s.hint}>optional · self-reported, shown as unverified</span></span>
              <input className={s.input} maxLength={30} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="@yourhandle" value={owner.handle ?? ""}
                onChange={(e) => setOwner({ handle: e.target.value })} />
              {(errors?.handle ?? liveHandleError) && <span className={s.error} role="alert">{errors?.handle ?? liveHandleError}</span>}
            </label>
          </section>

          {slots.map((slot) => (
            <SlotCard
              key={slot.key}
              slot={slot}
              rigs={entries.find((e) => e.slot === slot.key)?.rigs ?? []}
              tools={tools}
              error={errors?.slots[slot.key]}
              onChange={(rigs) => setRigs(slot.key, rigs)}
              onPending={(t) => setPending((p) => [...p.filter((x) => x.name.toLowerCase() !== t.name.toLowerCase()), t])}
            />
          ))}
        </div>

        <aside className={s.aside} aria-label="Preview">
          <div className={s.saveBar}>
            {(owner.display_name?.trim() || shownHandle) && (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <XAvatar handle={shownHandle} name={owner.display_name ?? ""} size={40} />
                <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                  <strong style={{ fontSize: 15 }}>{owner.display_name?.trim() || "Your name"}</strong>
                  {shownHandle && <HandleLine handle={shownHandle} />}
                </div>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span style={{ display: "flex", flexDirection: "column", fontSize: 14 }}>
                <span className="muted" aria-live="polite">{`${ready} of ${slots.length} slots ready`}</span>
                {attention.length > 0 && (
                  <span className={s.attention}>{`${attention.length} need${attention.length === 1 ? "s" : ""} attention: ${attention.map((x) => x.label).join(", ")}`}</span>
                )}
              </span>
              <button type="button" className="btn" onClick={save}>{initial.source === "edit" ? "Save changes" : "Save & get link"}</button>
            </div>
            {errors?.general && <span className={s.error} role="alert">{errors.general}</span>}
            {errors && hasErrors(errors) && !errors.general && <span className={s.error}>Fix the highlighted fields first, or clear those slots.</span>}
            {saved && (
              <>
                <span style={{ fontSize: 14 }}>Saved on this device. Your share link:</span>
                <div className={s.shareBox}>
                  <input className={s.input} readOnly value={saved.url} onFocus={(e) => e.currentTarget.select()} aria-label="Share link" />
                  <button type="button" className="btn small" onClick={() => copy(saved.url)}>{copied ? "Copied" : "Copy"}</button>
                </div>
                <a className="btn secondary small" style={{ alignSelf: "flex-start" }} href={saved.url}>Open share page</a>
              </>
            )}
          </div>

          {view && (
            <>
              <RenderedStack view={view} variant={doc.stack.default_variant} tone={doc.stack.default_tone} format="og" maxWidth={460} />
              <span className={s.label}>Pick a design <span className={s.hint}>sets the default for your share page</span></span>
              <VariantPicker view={view} variant={doc.stack.default_variant} tone={doc.stack.default_tone} columns={2} onPick={pick} />
            </>
          )}

          {mine.length > 0 && (
            <div className={s.saveBar}>
              <span className={s.label}>My stacks on this device</span>
              <div className={s.stacksList}>
                {mine.map((m) => (
                  <div key={m.id} className={s.stackItem}>
                    <span>{m.doc.stack.title}</span>
                    <span className={s.inline}>
                      <a href={`?from=${encodeURIComponent(m.id)}`}>Edit</a>
                      <a href={shareUrl(m.doc, siteOrigin())}>Open</a>
                      <button type="button" className={s.linkBtn} style={{ color: "#a12424" }}
                        onClick={() => { if (window.confirm(`Delete "${m.doc.stack.title}" from this device?`)) { deleteLocalStack(m.id); setMine(listLocalStacks()); } }}>
                        Delete
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
