import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getType } from '$lib/domain/catalog';
import { PLATE_H } from '$lib/domain/placement';
import type { BrickTypeId } from '$lib/domain/types';

const STUD_R = 0.3;
const STUD_H = 0.22;
const STUD_SEGMENTS = 16;

const cache = new Map<BrickTypeId, BufferGeometry>();

/**
 * One merged geometry (body + studs) per brick type, centered on the footprint
 * so instance rotation about Y is a pure matrix op. Built once, shared by the
 * instanced mesh, the ghost, and every future consumer.
 */
export function brickGeometry(typeId: BrickTypeId): BufferGeometry {
	const cached = cache.get(typeId);
	if (cached) return cached;

	const t = getType(typeId);
	const h = t.h * PLATE_H;
	const parts: BufferGeometry[] = [new BoxGeometry(t.w, h, t.d)];
	for (let x = 0; x < t.w; x++) {
		for (let z = 0; z < t.d; z++) {
			const stud = new CylinderGeometry(STUD_R, STUD_R, STUD_H, STUD_SEGMENTS);
			stud.translate(x - t.w / 2 + 0.5, h / 2 + STUD_H / 2, z - t.d / 2 + 0.5);
			parts.push(stud);
		}
	}
	const merged = mergeGeometries(parts);
	for (const p of parts) p.dispose();
	cache.set(typeId, merged);
	return merged;
}
