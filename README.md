# Brick Builder — infinite creation sandbox

A fast LEGO-style building sandbox: click bricks onto an infinite baseplate, generate
models from a text prompt, import GLB/GLTF models as bricks, and export a sourceable
parts list for every build.

**Stack:** SvelteKit 2 · Svelte 5 · Threlte 8 (three.js) · XState 5 · three-mesh-bvh · Vitest · oxlint

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run verify     # oxlint + svelte-check + vitest
```

## AI generation

The `/api/generate` route walks a provider chain and uses the first one configured
(copy `.env.example` → `.env.local`):

1. **Cerebras** — `CEREBRAS_API_KEY` (+ optional `CEREBRAS_MODEL`, `CEREBRAS_BASE_URL`)
2. **GLM-5.1 on Modal** — `GLM_MODAL_KEY` (OpenAI-compatible)
3. **Mock** — no keys: a deterministic local builder (pyramid/tower/wall/heart shapes)
   so the whole flow works offline.

LLM output is untrusted: the server validates part ids, clamps coordinates, and the
client drops anything that collides before committing one undoable batch.

## Architecture

```
src/lib/domain/     pure data + functions, zero framework imports (vitest-covered)
  catalog.ts        real parts w/ BrickLink numbers, LEGO palette
  grid.ts           stud/plate lattice, occupancy, collision
  commands.ts       reversible ops (copy-on-write), batch placement
  placement.ts      raycast hit → snapped grid cell
  merge.ts          greedy voxel → largest-brick merge (wall-bond stagger)
  bom.ts            parts list, CSV + BrickLink wanted-list XML
src/lib/machines/   XState 5 editor machine — the single writer of editor data
                    (parallel regions: tool build/erase · assist idle/generating/importing)
src/lib/render/     brick geometry cache, shared material, per-frame hover state
src/lib/components/ Threlte scene: one InstancedMesh per brick type, instanceColor,
                    ghost preview, instanced-mesh picking
src/lib/import/     GLB → BVH parity-fill voxelization → merge.ts
src/lib/server/     LLM provider chain + deterministic mock builder
```

Design rules that keep it fast:

- **Rendering is instanced**: one draw call per brick type, colors via
  `instanceColor`, matrices rewritten only when the brick map changes, and every
  imperative write calls `invalidate()` (Threlte renders on demand).
- **The machine owns the data**: bricks/occupancy live in XState context and change
  only through events, so undo/redo/AI/import are all the same reversible `Op`.
- **Per-frame state stays out of the machine**: pointer hover runs through a Svelte
  rune, never through XState.

## Controls

Click to place · drag to orbit · `R` rotate · `X` erase · `Esc` build tool ·
`⌘Z` undo · `⇧⌘Z` redo. Parts panel links each line to BrickLink and exports
CSV or a wanted-list XML you can upload at bricklink.com.
