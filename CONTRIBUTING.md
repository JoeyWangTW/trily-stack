# Contributing

Read [docs/SPEC.md](docs/SPEC.md) first. It is the product brief and lists WP0's concrete decisions.

## Hard rules
- Never post, reply, DM or log into anything on X/Twitter. No X API calls. Don't contact anyone.
- No paid accounts, no payment info.
- Never copy tweet text into code or data. Evidence = post ID + URL + our own one-line note (≤140 chars).
- All UI copy in English. **Brand strings only in `src/config/brand.ts`** (the name will change). Every page and image shows the "powered by" mark.
- No login / auth.

## Folder ownership
Each work package owns its folders. Don't edit someone else's folder; open an issue or PR comment instead.

| Folder | Owner |
|---|---|
| `src/core`, `src/data`, `src/config`, `src/renderers/shared`, `src/renderers/index.ts`, `src/components/render`, `src/components/brand`, `src/app/layout.tsx`, `fixtures/`, `.github/` | WP0 |
| `src/app/build`, `src/app/s`, `src/components/builder` | WP-B builder |
| `src/renderers/layers` | WP-C1 |
| `src/renderers/label` | WP-C2 |
| `src/renderers/kit` | WP-C3 |
| `data/seed`, `scripts/seed` | WP-A2 seed |
| `src/app/u`, `src/app/page.tsx`, `src/components/people` | WP-D celebrity pages + home |
| `src/app/lab` | WP0 builds, renderers fill (by implementing their renderer) |

## Contracts (frozen)
- `src/core/types.ts` — `StackView` is the **only** renderer input. Changes need a coordinated PR.
- `src/core/schema.ts` — zod schemas for StackDoc, slots, tools, people.
- `src/core/view.ts` — `toView(doc, snapshotId | "current", toolIndex, ctx?)`, `diffSnapshots()`.
- `src/renderers/index.ts` — `renderers: Record<VariantId, Renderer>`.
- UI and renderers read data only through `src/data` (`viewOf`, `getPersonStackDoc`, `shareUrl`, `decodeShareHash`, `loadLocalStack`, …), never `data/seed` directly, so the backend can move to Supabase without touching them.

## Renderer rules (Satori-compatible)
- Flexbox only; every `div` with more than one child (or any element child) sets `display: "flex"` explicitly.
- Inline styles only. No CSS grid, no className, no external CSS.
- `taste` and `meme` are two separately designed components, not a tone prop.
- Support each format you list: `page` (1080 wide), `og` (1200×630), `banner` (1500×500). Use `frameStyle(format)` from `renderers/shared`.
- Logos: committed PNGs in `public/logos/` (`pnpm logos:fetch`); use `ToolBadge` / `ItemLogo` (letter badge fallback). Don't hotlink.
- `src/renderers/renderers.test.ts` checks these rules against every fixture; keep it green.
- `/lab` shows every renderer × tone × fixture with a format switch and PNG download.

## Data rules
- Snapshots are immutable; exactly one `is_current`.
- Entries without new evidence: `carried_forward: true` + `last_confirmed` (greyed out after 12 months, `isStale()`).
- `evidence.stance`: first_person | demo | company_product | praise | advice. company_product and praise are **not** usage.
- Validate seed data with `validateDoc()` (tests do this for fixtures and Karpathy).

## Dev
```bash
pnpm install
pnpm dev          # http://localhost:3000/trily-stack/
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm fixtures     # regenerate fixtures/views after changing core, slots or tools
```
CI (`.github/workflows/ci.yml`) runs typecheck, lint, test and build on every push/PR and deploys `out/` to GitHub Pages from `main`.
