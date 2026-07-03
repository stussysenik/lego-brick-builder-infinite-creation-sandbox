import type { BufferGeometry } from 'three';

/** three-mesh-bvh extends three's prototypes; it ships the functions but not
 * the module augmentation, so we declare the optional members here. */
declare module 'three' {
	interface BufferGeometry {
		computeBoundsTree?: (options?: unknown) => void;
		disposeBoundsTree?: () => void;
	}
	interface Raycaster {
		firstHitOnly?: boolean;
	}
}
