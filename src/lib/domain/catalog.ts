import type { BrickType, BrickTypeId, LegoColor } from './types';

/** Real, sourceable parts — BrickLink part numbers verified against the standard system bricks. */
export const BRICK_TYPES: readonly BrickType[] = [
	{ id: '1x1', name: 'Brick 1×1', w: 1, d: 1, h: 3, part: '3005' },
	{ id: '1x2', name: 'Brick 1×2', w: 2, d: 1, h: 3, part: '3004' },
	{ id: '1x3', name: 'Brick 1×3', w: 3, d: 1, h: 3, part: '3622' },
	{ id: '1x4', name: 'Brick 1×4', w: 4, d: 1, h: 3, part: '3010' },
	{ id: '1x6', name: 'Brick 1×6', w: 6, d: 1, h: 3, part: '3009' },
	{ id: '2x2', name: 'Brick 2×2', w: 2, d: 2, h: 3, part: '3003' },
	{ id: '2x3', name: 'Brick 2×3', w: 3, d: 2, h: 3, part: '3002' },
	{ id: '2x4', name: 'Brick 2×4', w: 4, d: 2, h: 3, part: '3001' },
	{ id: '2x6', name: 'Brick 2×6', w: 6, d: 2, h: 3, part: '2456' },
	{ id: 'p1x1', name: 'Plate 1×1', w: 1, d: 1, h: 1, part: '3024' },
	{ id: 'p1x2', name: 'Plate 1×2', w: 2, d: 1, h: 1, part: '3023' },
	{ id: 'p2x2', name: 'Plate 2×2', w: 2, d: 2, h: 1, part: '3022' },
	{ id: 'p2x4', name: 'Plate 2×4', w: 4, d: 2, h: 1, part: '3020' }
];

const BY_ID: ReadonlyMap<BrickTypeId, BrickType> = new Map(BRICK_TYPES.map((t) => [t.id, t]));

export function getType(id: BrickTypeId): BrickType {
	const t = BY_ID.get(id);
	if (!t) throw new Error(`Unknown brick type: ${id}`);
	return t;
}

export const isKnownType = (id: string): boolean => BY_ID.has(id);

/** Full-height bricks largest-first — the greedy merge preference order. */
export const MERGE_ORDER: readonly BrickType[] = BRICK_TYPES.filter((t) => t.h === 3).toSorted(
	(a, b) => b.w * b.d - a.w * a.d
);

export const PALETTE: readonly LegoColor[] = [
	{ name: 'White', hex: '#F2F3F2', bl: 1 },
	{ name: 'Light Bluish Gray', hex: '#A0A5A9', bl: 86 },
	{ name: 'Dark Bluish Gray', hex: '#6C6E68', bl: 85 },
	{ name: 'Black', hex: '#1B2A34', bl: 11 },
	{ name: 'Red', hex: '#C91A09', bl: 5 },
	{ name: 'Dark Red', hex: '#720E0F', bl: 59 },
	{ name: 'Orange', hex: '#FE8A18', bl: 4 },
	{ name: 'Yellow', hex: '#F2CD37', bl: 3 },
	{ name: 'Lime', hex: '#BBE90B', bl: 34 },
	{ name: 'Green', hex: '#237841', bl: 6 },
	{ name: 'Dark Turquoise', hex: '#008F9B', bl: 39 },
	{ name: 'Medium Azure', hex: '#36AEBF', bl: 156 },
	{ name: 'Blue', hex: '#0055BF', bl: 7 },
	{ name: 'Dark Purple', hex: '#3F3691', bl: 89 },
	{ name: 'Dark Pink', hex: '#C870A0', bl: 47 },
	{ name: 'Reddish Brown', hex: '#582A12', bl: 88 },
	{ name: 'Tan', hex: '#E4CD9E', bl: 2 }
];
