<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import { Grid, OrbitControls, interactivity } from '@threlte/extras';
	import { Matrix4, Vector3, type InstancedMesh } from 'three';
	import { useSelector } from '@xstate/svelte';
	import { editor } from '$lib/machines/editorActor';
	import { BRICK_TYPES, getType } from '$lib/domain/catalog';
	import { placementCell } from '$lib/domain/placement';
	import { hover } from '$lib/render/hover.svelte';
	import BrickInstances from './BrickInstances.svelte';
	import Ghost from './Ghost.svelte';
	import type { SceneHit } from '$lib/render/types';
	import type { Brick } from '$lib/domain/types';

	interactivity();

	// dev console access for scene-graph debugging
	if (import.meta.env.DEV) {
		const { scene } = useThrelte();
		(window as unknown as Record<string, unknown>).__scene = scene;
	}

	const bricksMap = useSelector(editor, (s) => s.context.data.bricks);
	const erasing = useSelector(editor, (s) => s.matches({ tool: 'erase' }));

	const groups = $derived.by(() => {
		const byType = new Map<string, Brick[]>();
		for (const b of $bricksMap.values()) {
			let arr = byType.get(b.type);
			if (!arr) byType.set(b.type, (arr = []));
			arr.push(b);
		}
		return byType;
	});

	const tmpMatrix = new Matrix4();
	const tmpNormal = new Vector3();

	/** Face normals come back in geometry space — lift them to world space,
	 * composing the instance matrix when the hit is on an InstancedMesh. */
	function worldNormal(e: SceneHit): Vector3 {
		tmpNormal.copy(e.face?.normal ?? { x: 0, y: 1, z: 0 });
		if (e.instanceId !== undefined) {
			const inst = e.object as InstancedMesh;
			inst.getMatrixAt(e.instanceId, tmpMatrix);
			tmpMatrix.premultiply(inst.matrixWorld);
			tmpNormal.transformDirection(tmpMatrix);
		} else {
			tmpNormal.transformDirection(e.object.matrixWorld);
		}
		return tmpNormal;
	}

	function targetCell(e: SceneHit): { x: number; y: number; z: number } {
		const ctx = editor.getSnapshot().context;
		const t = getType(ctx.selectedType);
		const w = ctx.rotation === 0 ? t.w : t.d;
		const d = ctx.rotation === 0 ? t.d : t.w;
		return placementCell(e.point, worldNormal(e), w, d, t.h);
	}

	function onMove(e: SceneHit): void {
		hover.cell = $erasing ? null : targetCell(e);
	}

	function onGroundClick(e: SceneHit): void {
		if (e.delta > 5 || $erasing) return;
		editor.send({ type: 'place', ...targetCell(e) });
	}

	function onBrickHit(e: SceneHit, brickId: number): void {
		if (e.delta > 5) return;
		e.stopPropagation();
		if ($erasing) editor.send({ type: 'erase', id: brickId });
		else editor.send({ type: 'place', ...targetCell(e) });
	}
</script>

<T.PerspectiveCamera makeDefault position={[26, 22, 26]} fov={45}>
	<OrbitControls
		enableDamping
		dampingFactor={0.12}
		maxPolarAngle={Math.PI / 2 - 0.04}
		minDistance={4}
		maxDistance={160}
		target={[0, 1, 0]}
	/>
</T.PerspectiveCamera>

<T.HemisphereLight args={['#cdd9ff', '#3b3f48', 0.55]} />
<T.DirectionalLight
	position={[24, 48, 16]}
	intensity={1.7}
	castShadow
	shadow.mapSize.width={2048}
	shadow.mapSize.height={2048}
	shadow.camera.left={-48}
	shadow.camera.right={48}
	shadow.camera.top={48}
	shadow.camera.bottom={-48}
	shadow.camera.far={140}
	shadow.bias={-0.0002}
/>

<T.Mesh
	rotation.x={-Math.PI / 2}
	receiveShadow
	onclick={onGroundClick}
	onpointermove={onMove}
>
	<T.PlaneGeometry args={[512, 512]} />
	<T.MeshStandardMaterial color="#23262e" roughness={0.95} />
</T.Mesh>

<Grid
	position.y={0.002}
	cellSize={1}
	sectionSize={8}
	cellColor="#3a3e49"
	sectionColor="#4d5261"
	fadeDistance={140}
	infiniteGrid
/>

{#each BRICK_TYPES as t (t.id)}
	<BrickInstances type={t} bricks={groups.get(t.id) ?? []} onhit={onBrickHit} onmove={onMove} />
{/each}

<Ghost />
