# Trily — MVP spec (WP0 brief)

"Trily" is an AI-stack sharing MVP. Owner: Joey Wang (GitHub JoeyWangTW). This is the original WP0 brief, kept so every later work package reads the same source of truth. Where WP0 made a concrete decision, it is noted under **WP0 decisions** at the end.

## Hard rules
- Never post, reply, DM or log into anything on X/Twitter. No X API calls. Don't contact anyone.
- Don't create paid accounts or enter payment info anywhere.
- Don't copy any tweet text into code or data; evidence = post ID + URL + our own one-line note only.
- All UI copy in English. Brand: "Trily", with a "powered by Trily" mark on pages and images. Brand strings live in ONE config file (`src/config/brand.ts`) because the name will change.
- No login / auth in the MVP.

## Repo & hosting
- Public repo JoeyWangTW/trily-stack.
- First preview hosting = GitHub Pages. Next.js (App Router, TypeScript, strict) with `output: "export"`, `basePath: "/trily-stack"`, `trailingSlash: true`, images unoptimized. Deployed by a GitHub Actions workflow (actions/upload-pages-artifact + actions/deploy-pages) on push to main; Pages build_type=workflow. URL: https://joeywangtw.github.io/trily-stack/
- No database yet. A thin data-access layer (`src/data/`) lets us later swap to Vercel + Supabase Postgres (the real target backend) without touching UI/renderers:
  - curated data (slots, tools, people) = JSON in `data/seed/`, imported at build time;
  - anonymous user stacks = localStorage + share URL that carries the stack compressed in the URL hash (lz-string), e.g. `/s/#d=<compressed StackDoc>`. Static pages can't have dynamic slugs, so use the hash.
- Images (OG 1200x630, banner 1500x500): generated client-side for download (html-to-image). Renderers MUST still be Satori-compatible (flexbox only, every multi-child div has `display:flex` explicitly, inline styles only, no CSS grid, no external CSS) so later we can render them server-side with next/og.
- Tooling: pnpm, eslint, vitest, zod. CI runs typecheck + test + build.

## Product
No-login builder where anyone builds their "AI stack" across 4 starting categories; public stack page; three visual renderers, each with TWO SEPARATE designs (taste and meme are separately designed components, NOT a tone toggle); pre-built celebrity profiles with stack history over time (snapshots) and evidence links. Hardware only enters via the personal-agent `device` facet for now.

### Starting categories (slot registry: `data/seed/slots.json` drives both the builder form and rendering)
1. **coding_agent** — composite, up to 3 rigs (roles primary / secondary / specific_tasks). Facets: model (tool_multi, max 2, free-text version e.g. "5.5"), harness (tool_multi, max 2), client (enum_single: desktop_app, cli, ide, web, mobile, remote_ssh).
2. **personal_agent** — up to 2. Facets: agent (tool single), runs_on (enum: cloud_hosted, local_machine, own_vps, hybrid), device (tool, only when local_machine/own_vps), model (optional).
3. **dictation** — tool (single), mode (enum: dictation, voice_chat), input_device (optional free text, e.g. AirPods).
4. **memory** — methods (enum_multi: built_in_memory, instruction_files (CLAUDE.md/AGENTS.md), notes_vault, mcp_memory_service, self_built_wiki, none), tools (tool_multi), shared_across_agents (enum: yes, no, partly).

Common per rig: role, weight_pct (optional), cost_monthly_usd (optional), note (<=140 chars plain text). Celebrity entries additionally carry confidence (high/medium/low) and evidence[].

Seed tool options (names to verify later; models stored as family + free-text version):
- model: Claude Opus, Claude Sonnet, GPT, Gemini, Grok, Kimi, DeepSeek, GLM, Qwen
- harness: Claude Code, Codex, Cursor, OpenCode, Gemini CLI, T3 Code, Windsurf, GitHub Copilot, Antigravity, pi, Hermes. Trends: Codex rising, Claude Code rising, Cursor declining, Windsurf declining.
- personal agent: Grok Bot, Hermes, OpenClaw, dot, Manus, Hark (+ "Codex/Claude Code as personal agent"). All rising.
- device: Mac mini, Mac Studio, MacBook, VPS (Hetzner etc.) — Mac mini & Mac Studio rising
- dictation: Wispr Flow (rising), Superwhisper, ChatGPT Voice, Apple Dictation
- memory tools: Obsidian (rising), Notion, NotebookLM, claude-mem, mem0, Honcho, Granola

Logos: committed PNGs under `public/logos/` (see Logos below); never hotlinked. Letter-badge fallback when `logo_url` is null or the image fails.

### StackDoc (stored JSON) — example shape
```json
{
 "schema_version":"1.0",
 "stack":{"id":"stk_karpathy","slug":"karpathy","owner":{"type":"person","person_id":"per_karpathy"},"title":"Andrej Karpathy's AI stack","listed":true,"unofficial":true,"default_variant":"layers","default_tone":"taste"},
 "snapshots":[{"id":"snp_karpathy_2026_11","as_of":"2026-11-01","is_current":true,"source_kind":"curated",
   "entries":[{"slot":"coding_agent","rigs":[{"role":"primary","weight_pct":null,"facets":{"model":[{"tool":"claude-opus","version":"5.5","detail":"Medium effort"}],"harness":[{"tool":"claude-code"}],"client":{"enum":"desktop_app"}}}],
     "confidence":"high","note":"Default combo while building a weekend side project",
     "evidence":[{"kind":"x_post","post_id":"2116957135661945283","url":"https://x.com/karpathy/status/2116957135661945283","posted_on":"2026-11-01","stance":"first_person","note":"Weekend side project, defaulting to Claude Code desktop + Opus"}]}]}]
}
```
Rules: snapshots immutable; exactly one `is_current`; `carried_forward` + `last_confirmed` for entries without new evidence (grey out if >12 months); `evidence.stance` in first_person | demo | company_product | praise | advice (company_product/praise are NOT "uses"); `evidence.note` is our own words, never tweet text, <=140 chars. Owner type person|anon; `owner_x_user_id` / `claimed_at` reserved for later claiming.

### Contracts — frozen
`src/core/types.ts` (Tone, Format, VariantId, ToolView, PartView, RigView, SlotView, StackView, Renderer). `StackView` is the ONLY renderer input: expanded, serializable, no data deps.
- `src/core/view.ts`: `toView(doc, snapshotId | "current", toolIndex) => StackView`; `diffSnapshots()` computing added/removed/replaced.
- `src/renderers/index.ts`: `export const renderers: Record<VariantId, Renderer>`.
- zod schemas for StackDoc + slots + tools + people in `src/core/schema.ts`.

### Folder ownership
| Folder | Owner |
|---|---|
| `src/core`, `src/data`, `src/config`, `src/renderers/shared`, `src/renderers/index.ts`, `src/components/render`, `src/app/layout.tsx`, `fixtures/` | WP0 |
| `src/app/build`, `src/app/s`, `src/components/builder` | WP-B builder |
| `src/renderers/layers` | WP-C1 |
| `src/renderers/label` | WP-C2 |
| `src/renderers/kit` | WP-C3 |
| `data/seed`, `scripts/seed` | WP-A2 seed |
| `src/app/u`, `src/app/page.tsx`, `src/components/people` | WP-D celebrity pages + home |
| `src/app/lab` | WP0 builds, renderers fill |

## WP0 decisions
- **Tools** have `kinds: ToolKind[]` (first = primary kind, exposed as `ToolView.kind`), so Claude Code / Codex / Hermes can be both a harness and a personal agent. Kinds: model, harness, personal_agent, device, dictation, memory_tool.
- **Facet values** in a rig: tool facets are always an array of `{ tool?, custom_name?, version?, detail? }` (exactly one of `tool` / `custom_name`; `custom_name` = free-text tool not in tools.json); `enum_single` = `{ "enum": "x" }`; `enum_multi` = `{ "enums": [...] }`; `text` = `{ "text": "..." }`.
- **No facet is mandatory** in coding_agent (Karpathy's 2025 "specific tasks" rig is only a model); validation requires each rig to have at least one facet.
- **Part labels** are `name + " " + version` (detail is not shown in StackView).
- **diffSnapshots** identity is the part label, so version bumps are replacements; removed/added tools in the same slot+facet pair up as `replaced`.
- **rev** = FNV-style 64-bit hash of the stable-stringified view without `rev`.
- **people**: `data/seed/people.json` is the person registry; each person's StackDoc lives in `data/seed/people/<slug>.json` and must be registered in `data/seed/people/index.ts`.
- **Format sizes** live in `FORMAT_SIZE` (types.ts): page 1080 wide (content height), og 1200x630, banner 1500x500.
- **Share copy links**: person stacks link to `/u/<slug>/`; anonymous stacks link to `/build/` (the view doesn't carry the share hash).

## Logos

Tool logos are fetched from each tool's public site icon (apple-touch-icon / favicon, then Google s2, then DuckDuckGo) for identification purposes only, re-encoded to 128x128 PNG and committed to `public/logos/<id>.png`. Models use their lab's logo. `tools.json` stores `logo_url: "logos/<id>.png"`, resolved under the basePath by `assetUrl`. Any logo can be replaced by dropping a new PNG in place; run `pnpm logos:fetch [--force] [ids...]` to refetch. Tools without a usable icon keep `logo_url: null` and render the letter badge. Logos are trademarks of their owners and do not imply endorsement.
