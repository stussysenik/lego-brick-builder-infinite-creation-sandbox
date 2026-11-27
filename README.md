# Brick Builder — infinite creation sandbox

A browser brick sandbox that exports a parts list you can actually order from BrickLink.

**Reviewed 2026-11-27** · 2026-07-03 → 2026-07-07 · 2 commits

- **What it is** — SvelteKit and Threlte editor with an endless stud grid, prompt generation, and GLB voxelization.
- **Focus** — Keep a playful 3D toy grounded in real, purchasable parts rather than decorative blocks.
- **Learning outcome** — Place, generate, or import bricks, then export CSV or BrickLink wanted-list XML.
- **Innovation** — XState is the single writer of brick state: clicks, AI output, and imports all become the same reversible `Op`, keeping undo uniform.
- **Build** — 4 days, 2 commits

## Screenshots / evidence

No captured visual surface — no screenshots were committed in this checkout.

## Run

```bash
npm install
npm run dev
npm run verify
```

## Details

- Provider chain: Cerebras, then GLM-5.1 on Modal, then a deterministic local mock, so generation works offline without keys.
