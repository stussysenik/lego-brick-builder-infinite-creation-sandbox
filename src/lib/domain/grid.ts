import { getType } from './catalog';
import type { Brick } from './types';

export const cellKey = (x: number, y: number, z: number): string => `${x},${y},${z}`;

/** Footprint in world axes after rotation. */
export function footprint(b: Brick): { w: number; d: number; h: number } {
	const t = getType(b.type);
	return b.rot === 0 ? { w: t.w, d: t.d, h: t.h } : { w: t.d, d: t.w, h: t.h };
}

export function* brickCells(b: Brick): Generator<[number, number, number]> {
	const { w, d, h } = footprint(b);
	for (let x = b.x; x < b.x + w; x++)
		for (let y = b.y; y < b.y + h; y++) for (let z = b.z; z < b.z + d; z++) yield [x, y, z];
}

export function canPlace(occ: ReadonlyMap<string, number>, b: Brick): boolean {
	if (b.y < 0) return false;
	for (const [x, y, z] of brickCells(b)) if (occ.has(cellKey(x, y, z))) return false;
	return true;
}
