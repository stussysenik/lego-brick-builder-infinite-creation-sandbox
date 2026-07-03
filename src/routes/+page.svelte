<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { PCFShadowMap } from 'three';
	import Scene from '$lib/components/Scene.svelte';
	import Toolbar from '$lib/components/Toolbar.svelte';
	import SidePanel from '$lib/components/SidePanel.svelte';
	import { editor } from '$lib/machines/editorActor';
	import { hover } from '$lib/render/hover.svelte';

	function onkeydown(e: KeyboardEvent): void {
		const target = e.target as HTMLElement;
		if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
		const mod = e.metaKey || e.ctrlKey;
		if (mod && e.key.toLowerCase() === 'z') {
			e.preventDefault();
			editor.send({ type: e.shiftKey ? 'redo' : 'undo' });
		} else if (e.key === 'r' || e.key === 'R') {
			editor.send({ type: 'rotate' });
		} else if (e.key === 'x' || e.key === 'X') {
			editor.send({ type: 'tool.toggle' });
		} else if (e.key === 'Escape') {
			editor.send({ type: 'tool.build' });
		}
	}
</script>

<svelte:head>
	<title>Brick Builder — infinite creation sandbox</title>
	<meta
		name="description"
		content="A fast LEGO-style brick building sandbox. Build, generate with AI, import 3D models, and source every part."
	/>
</svelte:head>

<svelte:window {onkeydown} />

<div class="app">
	<div
		class="viewport"
		role="application"
		aria-label="3D build area"
		onpointerleave={() => (hover.cell = null)}
	>
		<Canvas shadows={PCFShadowMap}>
			<Scene />
		</Canvas>
	</div>

	<header>
		<h1>Brick Builder</h1>
		<p>
			click to place · drag to orbit · <kbd>R</kbd> rotate · <kbd>X</kbd> erase ·
			<kbd>⌘Z</kbd> undo
		</p>
	</header>

	<Toolbar />
	<SidePanel />
</div>

<style>
	.app {
		position: fixed;
		inset: 0;
		overflow: hidden;
	}
	.viewport {
		position: absolute;
		inset: 0;
	}
	header {
		position: absolute;
		top: 16px;
		left: 20px;
		pointer-events: none;
		user-select: none;
	}
	h1 {
		margin: 0;
		font-size: 17px;
		font-weight: 700;
		letter-spacing: -0.01em;
	}
	header p {
		margin: 4px 0 0;
		font-size: 12px;
		color: var(--text-dim);
	}
	kbd {
		font-family: inherit;
		padding: 1px 5px;
		border-radius: 4px;
		background: rgb(255 255 255 / 0.08);
		border: 1px solid var(--panel-border);
		font-size: 11px;
	}
</style>
