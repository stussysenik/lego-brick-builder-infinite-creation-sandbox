/**
 * Core domain types. Pure data — no framework, no three.js.
 *
 * Coordinate system (data-oriented, integer lattice):
 * - x, z: stud coordinates (1 stud = 8mm = 1 world unit)
 * - y: plate coordinates (1 plate = 3.2mm = 0.4 world units; a brick is 3 plates)
 * - A brick occupies cells [x, x+w) × [y, y+h) × [z, z+d), rot=1 swaps w/d.
 */

export type BrickTypeId = string;

export interface BrickType {
	readonly id: BrickTypeId;
	readonly name: string;
	/** studs along local X */
	readonly w: number;
	/** studs along local Z */
	readonly d: number;
	/** height in plates (brick = 3, plate = 1) */
	readonly h: number;
	/** BrickLink part number, for sourcing */
	readonly part: string;
}

/** 0 = footprint w×d as declared, 1 = rotated 90° (d×w) */
export type Rotation = 0 | 1;

export interface Brick {
	readonly id: number;
	readonly type: BrickTypeId;
	/** index into PALETTE */
	readonly color: number;
	readonly x: number;
	readonly y: number;
	readonly z: number;
	readonly rot: Rotation;
}

export interface LegoColor {
	readonly name: string;
	/** sRGB hex, LEGO official approximation */
	readonly hex: string;
	/** BrickLink color id, for sourcing */
	readonly bl: number;
}

/** Live editor data. Occupancy maps cell key → brick id for O(1) collision. */
export interface EditorData {
	readonly bricks: ReadonlyMap<number, Brick>;
	readonly occ: ReadonlyMap<string, number>;
}

export type OpKind = 'place' | 'remove';

/** Reversible edit — the only way editor data changes. */
export interface Op {
	readonly kind: OpKind;
	readonly bricks: readonly Brick[];
}
