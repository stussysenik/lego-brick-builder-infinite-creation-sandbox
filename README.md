# Brick Builder — infinite creation sandbox

A fast LEGO-style building sandbox: click bricks onto an infinite baseplate, generate
models from a text prompt, import GLB/GLTF models as bricks, and export a sourceable
parts list for every build.

**Stack:** SvelteKit 2 · Svelte 5 · Threlte 8 (three.js) · XState 5 · three-mesh-bvh · Vitest · oxlint

---

## In 1 minute

It's a browser toy where you build things out of real LEGO bricks. Click to stack
bricks on an endless baseplate, orbit around your build, and undo/redo freely. Type
a prompt ("a small castle") and it generates a brick model for you; drop in a 3D
model file and it voxelizes into bricks. When you're done, export a real parts list —
with BrickLink part numbers — so you could actually buy and build it in the physical
world.

No account, no keys, no build step to try it: `npm install && npm run dev`.

---

## In 10 minutes

### What you can do

- **Build by hand** — click to place bricks on an infinite stud grid; they snap to the
  lattice and refuse to overlap. Orbit, rotate bricks, erase, undo/redo.
- **Generate from text** — type a prompt and the `/api/generate` route returns a brick
  model. With no API keys set it uses a deterministic **mock builder** (pyramid / tower
  / wall / heart), so the whole flow works offline.
- **Import a 3D model** — drop a GLB/GLTF; it's voxelized (BVH parity-fill) and merged
  into the largest real bricks that reproduce the shape.
- **Export a real parts list** — every build produces a Bill of Materials with BrickLink
  numbers, exportable as CSV or a BrickLink **wanted-list XML** you can upload at
  bricklink.com to price and buy the parts.

### Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run verify     # oxlint + svelte-check + vitest
```

### Controls

Click to place · drag to orbit · `R` rotate · `X` erase · `Esc` build tool ·
`⌘Z` undo · `⇧⌘Z` redo. The parts panel links each line to BrickLink and exports
CSV or wanted-list XML.

### AI generation

The `/api/generate` route walks a provider chain and uses the first one configured
(copy `.env.example` → `.env.local`):

1. **Cerebras** — `CEREBRAS_API_KEY` (+ optional `CEREBRAS_MODEL`, `CEREBRAS_BASE_URL`)
2. **GLM-5.1 on Modal** — `GLM_MODAL_KEY` (OpenAI-compatible)
3. **Mock** — no keys: a deterministic local builder so the whole flow works offline.

LLM output is untrusted: the server validates part ids, clamps coordinates, and the
client drops anything that collides before committing one undoable batch.

---

## The long version

### Architecture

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

### Design rules that keep it fast

- **Rendering is instanced**: one draw call per brick type, colors via
  `instanceColor`, matrices rewritten only when the brick map changes, and every
  imperative write calls `invalidate()` (Threlte renders on demand).
- **The machine owns the data**: bricks/occupancy live in XState context and change
  only through events, so undo/redo/AI/import are all the same reversible `Op`.
- **Per-frame state stays out of the machine**: pointer hover runs through a Svelte
  rune, never through XState.

### How the pieces fit

The **domain layer** is the heart: pure, framework-free, and unit-tested. Everything
above it — the state machine, the renderer, the AI route, the importer — is a thin
adapter that turns some input (a click, a prompt, a mesh) into domain `Op`s and hands
them to the machine. Because every mutation is a reversible `Op`, undo/redo is free and
uniform: a hand-placed brick, an AI-generated castle, and an imported model are all
just batches of the same operation.

The **importer and the AI builder converge** on the same `merge.ts` step — voxels in,
largest real bricks out — so an imported model and a generated model are built from the
same catalog and produce the same kind of sourceable parts list.

### Verify

```bash
npm run verify     # lint (oxlint) + typecheck (svelte-check) + tests (vitest)
```

The `domain/` layer carries the test weight because it holds the logic worth trusting;
the framework adapters stay thin enough to verify by running the app.
