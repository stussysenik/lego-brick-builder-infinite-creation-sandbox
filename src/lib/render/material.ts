import { MeshStandardMaterial } from 'three';

/** Single shared material for every brick instance — color comes from
 * per-instance instanceColor, so all types batch under one program. */
export const brickMaterial = new MeshStandardMaterial({
	color: 0xffffff,
	roughness: 0.35,
	metalness: 0
});
