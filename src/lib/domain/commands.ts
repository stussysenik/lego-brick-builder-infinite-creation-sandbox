import { brickCells, canPlace, cellKey } from './grid';
import type { Brick, EditorData, Op } from './types';

export const emptyData = (): EditorData => ({ bricks: new Map(), occ: new Map() });

export const invert = (op: Op): Op => ({
	kind: op.kind === 'place' ? 'remove' : 'place',
	bricks: op.bricks
});

/** Copy-on-write application — inputs are never mutated. */
export function applyOp(data: EditorData, op: Op): EditorData {
	const bricks = new Map(data.bricks);
	const occ = new Map(data.occ);
	for (const b of op.bricks) {
		if (op.kind === 'place') {
			bricks.set(b.id, b);
			for (const [x, y, z] of brickCells(b)) occ.set(cellKey(x, y, z), b.id);
		} else {
			bricks.delete(b.id);
			for (const [x, y, z] of brickCells(b)) occ.delete(cellKey(x, y, z));
		}
	}
	return { bricks, occ };
}

/**
 * Filters a batch (AI output, import) down to bricks that fit, checking each
 * against the board plus the batch's own already-accepted bricks.
 */
export function placeableSubset(data: EditorData, batch: readonly Brick[]): Brick[] {
	const occ = new Map(data.occ);
	const ok: Brick[] = [];
	for (const b of batch) {
		if (!canPlace(occ, b)) continue;
		ok.push(b);
		for (const [x, y, z] of brickCells(b)) occ.set(cellKey(x, y, z), b.id);
	}
	return ok;
}
