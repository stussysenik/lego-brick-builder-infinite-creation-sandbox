import { MERGE_ORDER } from './catalog';
import type { Brick, Rotation } from './types';

/**
 * Greedy per-layer merge of brick-height voxels into the largest catalog bricks.
 * Input: Map<"x,layer,z" → color index>, where one layer = one brick height (3 plates).
 * Output bricks use plate y-coordinates (layer * 3). Alternates preferred
 * orientation per layer for interlock, and never merges across colors.
 */
export function mergeVoxelsToBricks(voxels: ReadonlyMap<string, number>, startId = 1): Brick[] {
	const cells = new Map<string, { x: number; layer: number; z: number; color: number }>();
	for (const [key, color] of voxels) {
		const [x, layer, z] = key.split(',').map(Number);
		cells.set(key, { x, layer, z, color });
	}

	const claimed = new Set<string>();
	const out: Brick[] = [];
	let id = startId;

	const fits = (
		x: number,
		layer: number,
		z: number,
		w: number,
		d: number,
		color: number
	): boolean => {
		for (let dx = 0; dx < w; dx++)
			for (let dz = 0; dz < d; dz++) {
				const key = `${x + dx},${layer},${z + dz}`;
				if (claimed.has(key) || cells.get(key)?.color !== color) return false;
			}
		return true;
	};

	const claim = (x: number, layer: number, z: number, w: number, d: number): void => {
		for (let dx = 0; dx < w; dx++)
			for (let dz = 0; dz < d; dz++) claimed.add(`${x + dx},${layer},${z + dz}`);
	};

	const sorted = [...cells.values()].toSorted(
		(a, b) => a.layer - b.layer || a.z - b.z || a.x - b.x
	);

	for (const cell of sorted) {
		const key = `${cell.x},${cell.layer},${cell.z}`;
		if (claimed.has(key)) continue;
		// Alternate orientation preference per layer so seams interlock like a wall bond.
		const rotFirst: Rotation = cell.layer % 2 === 0 ? 0 : 1;
		let placed = false;
		for (const t of MERGE_ORDER) {
			for (const rot of [rotFirst, (1 - rotFirst) as Rotation]) {
				const w = rot === 0 ? t.w : t.d;
				const d = rot === 0 ? t.d : t.w;
				if (t.w !== t.d || rot === rotFirst) {
					if (fits(cell.x, cell.layer, cell.z, w, d, cell.color)) {
						claim(cell.x, cell.layer, cell.z, w, d);
						out.push({
							id: id++,
							type: t.id,
							color: cell.color,
							x: cell.x,
							y: cell.layer * 3,
							z: cell.z,
							rot
						});
						placed = true;
						break;
					}
				}
			}
			if (placed) break;
		}
	}
	return out;
}
