import {
	Box3,
	BufferGeometry,
	Color,
	Mesh,
	MeshStandardMaterial,
	Raycaster,
	Vector3
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';
import { PALETTE } from '$lib/domain/catalog';
import { mergeVoxelsToBricks } from '$lib/domain/merge';
import type { NewBrick } from '$lib/machines/editor.machine';

// BVH-accelerated raycasting — the voxel pass fires thousands of rays.
BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
Mesh.prototype.raycast = acceleratedRaycast;

/** Brick height in stud units (9.6mm / 8mm). */
const BRICK_H = 1.2;
const DEFAULT_STUDS = 32;
const MAX_LAYERS = 120;

const paletteRgb = PALETTE.map((c) => new Color(c.hex));

function nearestPaletteIndex(c: Color): number {
	let best = 0;
	let bestDist = Infinity;
	for (let i = 0; i < paletteRgb.length; i++) {
		const p = paletteRgb[i];
		const dist = (p.r - c.r) ** 2 + (p.g - c.g) ** 2 + (p.b - c.b) ** 2;
		if (dist < bestDist) {
			bestDist = dist;
			best = i;
		}
	}
	return best;
}

function materialColor(mesh: Mesh): Color {
	const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
	return mat instanceof MeshStandardMaterial || 'color' in mat
		? ((mat as MeshStandardMaterial).color ?? new Color('#ffffff'))
		: new Color('#ffffff');
}

/**
 * GLB/GLTF → bricks. Scales the model so its largest horizontal extent is
 * `targetStuds`, then parity-fills vertical columns (ray up through the model,
 * inside = odd crossing count) and greedy-merges the voxels into catalog bricks.
 * Works best on closed meshes; open meshes degrade to shell-ish results.
 */
export async function voxelizeGlb(file: File, targetStuds = DEFAULT_STUDS): Promise<NewBrick[]> {
	const buffer = await file.arrayBuffer();
	const gltf = await new GLTFLoader().parseAsync(buffer, '');
	const scene = gltf.scene;
	scene.updateMatrixWorld(true);

	const meshes: Mesh[] = [];
	scene.traverse((obj) => {
		if ((obj as Mesh).isMesh) {
			const mesh = obj as Mesh;
			mesh.geometry.computeBoundsTree?.();
			meshes.push(mesh);
		}
	});
	if (meshes.length === 0) throw new Error('No meshes found in the model');

	const bbox = new Box3().setFromObject(scene);
	const size = bbox.getSize(new Vector3());
	const maxXZ = Math.max(size.x, size.z);
	if (maxXZ <= 0 || size.y <= 0) throw new Error('Model has no volume');

	// world units per stud
	const stud = maxXZ / targetStuds;
	const nx = Math.max(1, Math.round(size.x / stud));
	const nz = Math.max(1, Math.round(size.z / stud));
	const ny = Math.min(MAX_LAYERS, Math.max(1, Math.round(size.y / (stud * BRICK_H))));

	const raycaster = new Raycaster();
	raycaster.firstHitOnly = false;
	const origin = new Vector3();
	const up = new Vector3(0, 1, 0);

	const voxels = new Map<string, number>();
	const halfX = Math.floor(nx / 2);
	const halfZ = Math.floor(nz / 2);

	for (let ix = 0; ix < nx; ix++) {
		for (let iz = 0; iz < nz; iz++) {
			origin.set(
				bbox.min.x + (ix + 0.5) * stud,
				bbox.min.y - stud,
				bbox.min.z + (iz + 0.5) * stud
			);
			raycaster.set(origin, up);
			raycaster.far = size.y + 2 * stud;
			const hits = raycaster.intersectObjects(meshes, false);
			if (hits.length < 2) continue;

			// walk crossings; odd depth = inside
			for (let h = 0; h + 1 < hits.length; h++) {
				if (h % 2 !== 0) continue;
				const enter = hits[h];
				const exit = hits[h + 1];
				const color = nearestPaletteIndex(materialColor(enter.object as Mesh));
				const yEnter = enter.point.y - bbox.min.y;
				const yExit = exit.point.y - bbox.min.y;
				const layer0 = Math.max(0, Math.floor(yEnter / (stud * BRICK_H) + 0.5));
				const layer1 = Math.min(ny - 1, Math.ceil(yExit / (stud * BRICK_H) - 0.5));
				for (let layer = layer0; layer <= layer1; layer++) {
					voxels.set(`${ix - halfX},${layer},${iz - halfZ}`, color);
				}
			}
		}
	}

	for (const mesh of meshes) mesh.geometry.disposeBoundsTree?.();
	if (voxels.size === 0) throw new Error('Voxelization produced nothing — is the mesh closed?');

	return mergeVoxelsToBricks(voxels).map(({ id: _id, ...rest }) => rest);
}
