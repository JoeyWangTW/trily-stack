// One-off generator for fixtures/docs/*.json (kept for reference; edit the JSON directly afterwards).
import fs from "node:fs";
const doc = (slug, title, owner, entries) => ({
  schema_version: "1.0",
  stack: { id: "stk_fx_" + slug.replace(/-/g, "_"), slug: "fx-" + slug, owner, title, listed: false, unofficial: false, default_variant: "layers", default_tone: "taste", owner_x_user_id: null, claimed_at: null },
  snapshots: [{ id: "snp_1", as_of: "2026-11-20", is_current: true, source_kind: "user", entries }],
});
const r = (role, facets, x = {}) => ({ role, facets, ...x });
const T = (tool, version) => ({ tool, ...(version ? { version } : {}) });
const C = (custom_name, version) => ({ custom_name, ...(version ? { version } : {}) });
const docs = {
  short: doc("short", "Sam's AI stack", { type: "anon", display_name: "Sam", handle: "samcodes" }, [
    { slot: "coding_agent", rigs: [r("primary", { model: [T("claude-opus", "5.5")], harness: [T("claude-code")], client: { enum: "cli" } })] },
    { slot: "personal_agent", rigs: [r("primary", { agent: [T("openclaw")], runs_on: { enum: "local_machine" }, device: [T("mac-mini")] })] },
    { slot: "dictation", rigs: [r("primary", { tool: [T("wispr-flow")], mode: { enum: "dictation" } })] },
  ]),
  full: doc("full", "Priya's full-send AI stack", { type: "anon", display_name: "Priya Raman", handle: "priya" }, [
    { slot: "coding_agent", rigs: [
      r("primary", { model: [T("claude-opus", "5.5"), T("gpt", "5.5")], harness: [T("claude-code"), T("codex")], client: { enum: "desktop_app" } }, { weight_pct: 60, cost_monthly_usd: 200, note: "Opus plans, GPT reviews" }),
      r("secondary", { model: [T("gemini", "3 Pro"), T("kimi", "K2")], harness: [T("cursor"), T("opencode")], client: { enum: "ide" } }, { weight_pct: 30, cost_monthly_usd: 40 }),
      r("specific_tasks", { model: [T("deepseek", "V4"), T("glm", "5")], harness: [T("pi"), T("t3-code")], client: { enum: "remote_ssh" } }, { weight_pct: 10, cost_monthly_usd: 10 }),
    ] },
    { slot: "personal_agent", rigs: [
      r("primary", { agent: [T("hermes")], runs_on: { enum: "own_vps" }, device: [T("vps")], model: [T("claude-sonnet", "5")] }, { cost_monthly_usd: 25 }),
      r("secondary", { agent: [T("grok-bot")], runs_on: { enum: "cloud_hosted" }, model: [T("grok", "5")] }, { cost_monthly_usd: 30 }),
    ] },
    { slot: "dictation", rigs: [r("primary", { tool: [T("wispr-flow")], mode: { enum: "voice_chat" }, input_device: { text: "AirPods Pro" } }, { cost_monthly_usd: 15 })] },
    { slot: "memory", rigs: [r("primary", { methods: { enums: ["built_in_memory", "instruction_files", "notes_vault", "mcp_memory_service", "self_built_wiki"] }, tools: [T("obsidian"), T("notion"), T("notebooklm"), T("claude-mem"), T("mem0")], shared_across_agents: { enum: "partly" } })] },
  ]),
  "long-names": doc("long-names", "Maximilian Alexander von Hohenzollern-Sigmaringen's extremely thorough and ever-growing AI stack", { type: "anon", display_name: "Maximilian Alexander von Hohenzollern-Sigmaringen", handle: "maximilian_alexander_vh" }, [
    { slot: "coding_agent", rigs: [
      r("primary", { model: [C("Experimental Frontier Reasoning Model", "2026-11-preview")], harness: [C("Internal Monorepo Refactoring Orchestrator")], client: { enum: "remote_ssh" } }),
      r("secondary", { model: [T("claude-sonnet", "5 extended thinking")], harness: [T("github-copilot")], client: { enum: "ide" } }),
    ] },
    { slot: "personal_agent", rigs: [r("primary", { agent: [C("Self-hosted Household Logistics Assistant")], runs_on: { enum: "local_machine" }, device: [C("Custom Liquid-Cooled Workstation")] })] },
    { slot: "memory", rigs: [r("primary", { methods: { enums: ["self_built_wiki", "instruction_files"] }, tools: [C("Personal Knowledge Graph Synchronization Daemon")], shared_across_agents: { enum: "yes" } })] },
  ]),
  "no-logos": doc("no-logos", "Unknown tools only", { type: "anon" }, [
    { slot: "coding_agent", rigs: [r("primary", { model: [C("Zeta", "1.0")], harness: [C("Quillshell")], client: { enum: "web" } })] },
    { slot: "personal_agent", rigs: [r("primary", { agent: [C("Butlerbot")], runs_on: { enum: "hybrid" } })] },
    { slot: "dictation", rigs: [r("primary", { tool: [C("Murmur")], mode: { enum: "dictation" } })] },
    { slot: "memory", rigs: [r("primary", { methods: { enums: ["notes_vault"] }, tools: [C("Inkwell"), C("Atticus")], shared_across_agents: { enum: "no" } })] },
  ]),
  sparse: doc("sparse", "Lee's AI stack", { type: "anon", display_name: "Lee" }, [
    { slot: "coding_agent", rigs: [r("primary", { harness: [T("cursor")], client: { enum: "ide" } })] },
  ]),
};
for (const [k, v] of Object.entries(docs)) fs.writeFileSync(`fixtures/docs/${k}.json`, JSON.stringify(v, null, 2) + "\n");
