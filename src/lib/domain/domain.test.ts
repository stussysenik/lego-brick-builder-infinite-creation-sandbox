import { describe, expect, it } from 'vitest';
import { brickCells, canPlace } from './grid';
import { applyOp, emptyData, invert, placeableSubset } from './commands';
import { bomToCsv, bomToWantedListXml, deriveBom } from './bom';
import { mergeVoxelsToBricks } from './merge';
import type { Brick } from './types';

const brick = (partial: Partial<Brick>): Brick => ({
	id: 1,
	type: '2x4',
	color: 4,
	x: 0,
	y: 0,
	z: 0,
	rot: 0,
	...partial
});

describe('grid', () => {
	it('enumerates footprint cells with rotation swap', () => {
		const cells0 = [...brickCells(brick({ type: '1x2', rot: 0 }))];
		// 1x2: w=2 studs along x, 1 along z, 3 plates tall → 6 cells
		expect(cells0).toHaveLength(6);
		expect(cells0).toContainEqual([1, 2, 0]);
		expect(cells0).not.toContainEqual([0, 0, 1]);

		const cells1 = [...brickCells(brick({ type: '1x2', rot: 1 }))];
		expect(cells1).toContainEqual([0, 0, 1]);
		expect(cells1).not.toContainEqual([1, 0, 0]);
	});

	it('rejects overlap and below-ground, accepts adjacency and stacking', () => {
		const data = applyOp(emptyData(), { kind: 'place', bricks: [brick({})] });
		expect(canPlace(data.occ, brick({ id: 2, x: 3, z: 1 }))).toBe(false); // overlaps
		expect(canPlace(data.occ, brick({ id: 2, x: 4 }))).toBe(true); // touching side
		expect(canPlace(data.occ, brick({ id: 2, y: 3 }))).toBe(true); // stacked on top
		expect(canPlace(data.occ, brick({ id: 2, x: 10, y: -1 }))).toBe(false); // below ground
	});
});

describe('commands', () => {
	it('place → invert → remove restores the empty state without mutating inputs', () => {
		const empty = emptyData();
		const op = { kind: 'place' as const, bricks: [brick({}), brick({ id: 2, y: 3 })] };
		const placed = applyOp(empty, op);
		expect(placed.bricks.size).toBe(2);
		expect(empty.bricks.size).toBe(0); // copy-on-write, original untouched

		const undone = applyOp(placed, invert(op));
		expect(undone.bricks.size).toBe(0);
		expect(undone.occ.size).toBe(0);
		expect(placed.bricks.size).toBe(2); // still untouched
	});

	it('placeableSubset drops colliding bricks incrementally', () => {
		const batch = [brick({ id: 1 }), brick({ id: 2, x: 2 }), brick({ id: 3, x: 6 })];
		const ok = placeableSubset(emptyData(), batch);
		// #2 overlaps #1 (2x4 at x=0 spans x∈[0,4)), #3 is clear
		expect(ok.map((b) => b.id)).toEqual([1, 3]);
	});
});

describe('bom', () => {
	it('groups by type+color and exports CSV / BrickLink wanted list', () => {
		const bricks = [
			brick({ id: 1 }),
			brick({ id: 2, x: 8 }),
			brick({ id: 3, type: '1x1', color: 0, x: 20 })
		];
		const bom = deriveBom(bricks);
		expect(bom).toHaveLength(2);
		const line24 = bom.find((l) => l.typeId === '2x4');
		expect(line24?.count).toBe(2);
		expect(line24?.part).toBe('3001');

		expect(bomToCsv(bom)).toContain('3001');
		const xml = bomToWantedListXml(bom);
		expect(xml).toContain('<ITEMID>3001</ITEMID>');
		expect(xml).toContain('<MINQTY>2</MINQTY>');
	});
});

describe('placement', () => {
	it('centers the footprint on top-face hits and snaps y to the surface', async () => {
		const { placementCell } = await import('./placement');
		// hit on top of a brick whose top surface is at y = 1.2 (3 plates)
		const cell = placementCell({ x: 2.1, y: 1.2, z: 0.4 }, { x: 0, y: 1, z: 0 }, 4, 2, 3);
		expect(cell).toEqual({ x: 0, y: 3, z: -1 });
	});

	it('snaps flush against side-face hits', async () => {
		const { placementCell } = await import('./placement');
		// hit the +x face of a brick ending at x = 4
		const cell = placementCell({ x: 4, y: 0.6, z: 1 }, { x: 1, y: 0, z: 0 }, 2, 2, 3);
		expect(cell.x).toBe(4);
		expect(cell.y).toBe(1);
	});
});

describe('merge', () => {
	it('merges a 4×2 same-color slab into one 2×4 brick', () => {
		const voxels = new Map<string, number>();
		for (let x = 0; x < 4; x++) for (let z = 0; z < 2; z++) voxels.set(`${x},0,${z}`, 4);
		const bricks = mergeVoxelsToBricks(voxels);
		expect(bricks).toHaveLength(1);
		expect(bricks[0].type).toBe('2x4');
	});

	it('does not merge across colors and covers every voxel exactly once', () => {
		const voxels = new Map<string, number>();
		for (let x = 0; x < 4; x++) voxels.set(`${x},0,0`, x < 2 ? 4 : 7);
		const bricks = mergeVoxelsToBricks(voxels);
		expect(bricks).toHaveLength(2);
		const covered = bricks.flatMap((b) => [...brickCells(b)].filter(([, y]) => y === 0));
		expect(covered).toHaveLength(4);
	});

	it('converts voxel layers to plate heights (layer 1 → y=3)', () => {
		const voxels = new Map([['0,1,0', 2]]);
		const [b] = mergeVoxelsToBricks(voxels);
		expect(b.y).toBe(3);
		expect(b.type).toBe('1x1');
	});
});
