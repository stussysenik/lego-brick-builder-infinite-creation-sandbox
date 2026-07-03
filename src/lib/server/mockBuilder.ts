import { mergeVoxelsToBricks } from '$lib/domain/merge';
import { PALETTE } from '$lib/domain/catalog';
import type { Brick } from '$lib/domain/types';

/**
 * Deterministic no-key fallback: parametric voxel shapes keyed off the prompt,
 * merged through the same greedy brick merger the GLB importer uses. Keeps the
 * whole flow exercisable before any LLM key is configured.
 */

const hash = (s: string): number => {
	let h = 2166136261;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
};

// first occurrence wins so plain "red" resolves to Red, not Dark Red
const COLOR_WORDS = new Map<string, number>();
for (const [i, c] of PALETTE.entries()) {
	const word = c.name.toLowerCase().split(' ').at(-1)!;
	if (!COLOR_WORDS.has(word)) COLOR_WORDS.set(word, i);
}

const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];

export function mockBuild(prompt: string): Brick[] {
	const p = prompt.toLowerCase();
	const seed = hash(p);
	const rainbow = p.includes('rainbow');
	let baseColor = seed % PALETTE.length;
	for (const [word, idx] of COLOR_WORDS) if (p.includes(word)) baseColor = idx;
	const colorAt = (layer: number): number =>
		rainbow ? (4 + layer) % PALETTE.length : baseColor;

	const voxels = new Map<string, number>();
	const put = (x: number, layer: number, z: number): void => {
		voxels.set(`${x},${layer},${z}`, colorAt(layer));
	};

	if (p.includes('heart')) {
		for (let row = 0; row < HEART.length; row++)
			for (let col = 0; col < HEART[row].length; col++)
				if (HEART[row][col] === 'X')
					for (let z = 0; z < 2; z++) put(col - 3, HEART.length - 1 - row, z);
	} else if (p.includes('tower') || p.includes('castle')) {
		const height = 8 + (seed % 5);
		for (let layer = 0; layer < height; layer++)
			for (let x = -2; x < 2; x++) for (let z = -2; z < 2; z++) put(x, layer, z);
		for (let x = -3; x < 3; x += 2) for (let z = -3; z < 3; z += 2) put(x, height, z);
	} else if (p.includes('wall')) {
		for (let layer = 0; layer < 4; layer++) for (let x = -6; x < 6; x++) put(x, layer, 0);
	} else {
		// default: stepped pyramid
		const size = 5 + (seed % 3);
		for (let layer = 0; layer < size; layer++) {
			const half = size - layer;
			for (let x = -half; x < half; x++) for (let z = -half; z < half; z++) put(x, layer, z);
		}
	}

	return mergeVoxelsToBricks(voxels);
}
