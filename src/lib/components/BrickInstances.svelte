<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import { Color, DynamicDrawUsage, Matrix4, type InstancedMesh } from 'three';
	import { PALETTE } from '$lib/domain/catalog';
	import { footprint } from '$lib/domain/grid';
	import { PLATE_H } from '$lib/domain/placement';
	import { brickGeometry } from '$lib/render/geometry';
	import { brickMaterial } from '$lib/render/material';
	import type { SceneHit } from '$lib/render/types';
	import type { Brick, BrickType } from '$lib/domain/types';

	interface Props {
		type: BrickType;
		bricks: Brick[];
		onhit: (e: SceneHit, brickId: number) => void;
		onmove: (e: SceneHit) => void;
	}

	const { type, bricks, onhit, onmove }: Props = $props();

	const { invalidate } = useThrelte();

	const geometry = $derived(brickGeometry(type.id));
	let mesh = $state<InstancedMesh>();

	// Capacity grows in powers of two; the mesh is recreated only on growth.
	const capacity = $derived(Math.max(64, 2 ** Math.ceil(Math.log2(Math.max(1, bricks.length)))));

	const tmpMatrix = new Matrix4();
	const tmpColor = new Color();

	$effect(() => {
		const m = mesh;
		if (!m) return;
		for (let i = 0; i < bricks.length; i++) {
			const b = bricks[i];
			const { w, d } = footprint(b);
			tmpMatrix.makeRotationY(b.rot === 1 ? Math.PI / 2 : 0);
			tmpMatrix.setPosition(b.x + w / 2, b.y * PLATE_H + (type.h * PLATE_H) / 2, b.z + d / 2);
			m.setMatrixAt(i, tmpMatrix);
			m.setColorAt(i, tmpColor.set(PALETTE[b.color]?.hex ?? '#ffffff'));
		}
		m.count = bricks.length;
		m.instanceMatrix.needsUpdate = true;
		if (m.instanceColor) m.instanceColor.needsUpdate = true;
		// Threlte renders on demand — imperative instance writes must invalidate.
		invalidate();
	});

	const brickIdAt = (e: SceneHit): number | undefined =>
		e.instanceId === undefined ? undefined : bricks[e.instanceId]?.id;
</script>

{#key capacity}
	<T.InstancedMesh
		args={[geometry, brickMaterial, capacity]}
		bind:ref={mesh}
		castShadow
		receiveShadow
		frustumCulled={false}
		oncreate={(ref: InstancedMesh) => {
			ref.count = 0;
			ref.instanceMatrix.setUsage(DynamicDrawUsage);
		}}
		onclick={(e: SceneHit) => {
			const id = brickIdAt(e);
			if (id !== undefined) onhit(e, id);
		}}
		onpointermove={onmove}
	/>
{/key}
