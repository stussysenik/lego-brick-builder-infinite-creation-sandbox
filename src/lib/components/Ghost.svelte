<script lang="ts">
	import { T } from '@threlte/core';
	import { useSelector } from '@xstate/svelte';
	import { editor } from '$lib/machines/editorActor';
	import { getType, PALETTE } from '$lib/domain/catalog';
	import { canPlace } from '$lib/domain/grid';
	import { PLATE_H } from '$lib/domain/placement';
	import { brickGeometry } from '$lib/render/geometry';
	import { hover } from '$lib/render/hover.svelte';

	const selType = useSelector(editor, (s) => s.context.selectedType);
	const selColor = useSelector(editor, (s) => s.context.selectedColor);
	const rot = useSelector(editor, (s) => s.context.rotation);
	const occ = useSelector(editor, (s) => s.context.data.occ);
	const erasing = useSelector(editor, (s) => s.matches({ tool: 'erase' }));

	const t = $derived(getType($selType));
	const fp = $derived($rot === 0 ? { w: t.w, d: t.d } : { w: t.d, d: t.w });
	const valid = $derived(
		hover.cell !== null &&
			canPlace($occ, { id: -1, type: $selType, color: $selColor, rot: $rot, ...hover.cell })
	);
</script>

{#if hover.cell && !$erasing}
	<T.Mesh
		geometry={brickGeometry($selType)}
		position={[
			hover.cell.x + fp.w / 2,
			hover.cell.y * PLATE_H + (t.h * PLATE_H) / 2,
			hover.cell.z + fp.d / 2
		]}
		rotation.y={$rot === 1 ? Math.PI / 2 : 0}
	>
		<T.MeshStandardMaterial
			transparent
			opacity={0.55}
			depthWrite={false}
			color={valid ? PALETTE[$selColor].hex : '#ff2244'}
			emissive={valid ? '#000000' : '#550000'}
		/>
	</T.Mesh>
{/if}
