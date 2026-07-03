export const PLATE_H = 0.4;

export interface Vec3 {
	readonly x: number;
	readonly y: number;
	readonly z: number;
}

const snap = (n: number, q: number, size: number): number =>
	n > 0.5 ? Math.round(q) : n < -0.5 ? Math.round(q) - size : Math.round(q - size / 2);

/**
 * Converts a raycast hit (world point + world face normal) into the grid cell
 * a w×d×h footprint should occupy: side hits snap flush to the hit face,
 * top hits center the footprint under the cursor, bottom hits hang the brick
 * below the face.
 */
export function placementCell(
	point: Vec3,
	normal: Vec3,
	w: number,
	d: number,
	h: number
): { x: number; y: number; z: number } {
	const eps = 0.01;
	const qx = point.x + normal.x * eps;
	const qy = point.y + normal.y * eps;
	const qz = point.z + normal.z * eps;

	let y = Math.floor(qy / PLATE_H + 1e-6);
	if (normal.y < -0.5) y -= h - 1;

	return { x: snap(normal.x, qx, w), y: Math.max(0, y), z: snap(normal.z, qz, d) };
}
