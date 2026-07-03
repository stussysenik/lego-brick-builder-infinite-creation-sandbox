import type { Face, Object3D, Vector3 } from 'three';

/** Structural subset of Threlte's interactivity event we actually consume. */
export interface SceneHit {
	point: Vector3;
	face?: Face | null;
	object: Object3D;
	instanceId?: number;
	/** pointer travel between down and up — used to ignore orbit drags */
	delta: number;
	stopPropagation: () => void;
}
