<script lang="ts">
	import { useSelector } from '@xstate/svelte';
	import { editor } from '$lib/machines/editorActor';
	import { BRICK_TYPES, PALETTE } from '$lib/domain/catalog';

	const selType = useSelector(editor, (s) => s.context.selectedType);
	const selColor = useSelector(editor, (s) => s.context.selectedColor);
	const rot = useSelector(editor, (s) => s.context.rotation);
	const erasing = useSelector(editor, (s) => s.matches({ tool: 'erase' }));
	const canUndo = useSelector(editor, (s) => s.context.undoStack.length > 0);
	const canRedo = useSelector(editor, (s) => s.context.redoStack.length > 0);
</script>

<div class="dock" role="toolbar" aria-label="Build tools">
	<div class="group bricks" aria-label="Brick types">
		{#each BRICK_TYPES as t (t.id)}
			<button
				class="brick-btn"
				class:active={$selType === t.id}
				class:plate={t.h === 1}
				aria-pressed={$selType === t.id}
				title={t.name}
				onclick={() => {
					editor.send({ type: 'select.type', id: t.id });
					editor.send({ type: 'tool.build' });
				}}
			>
				<span
					class="studs"
					style:grid-template-columns={`repeat(${t.w}, 1fr)`}
					style:grid-template-rows={`repeat(${t.d}, 1fr)`}
				>
					{#each { length: t.w * t.d } as _, i (i)}
						<i></i>
					{/each}
				</span>
			</button>
		{/each}
	</div>

	<div class="sep" aria-hidden="true"></div>

	<div class="group colors" aria-label="Colors">
		{#each PALETTE as c, i (c.bl)}
			<button
				class="swatch"
				class:active={$selColor === i}
				aria-pressed={$selColor === i}
				title={c.name}
				style:background={c.hex}
				onclick={() => editor.send({ type: 'select.color', color: i })}
			></button>
		{/each}
	</div>

	<div class="sep" aria-hidden="true"></div>

	<div class="group actions">
		<button title="Rotate (R)" onclick={() => editor.send({ type: 'rotate' })}>
			<span class:rotated={$rot === 1}>⟳</span>
		</button>
		<button
			title="Erase (X)"
			class:danger={$erasing}
			aria-pressed={$erasing}
			onclick={() => editor.send({ type: 'tool.toggle' })}
		>
			✕
		</button>
		<button title="Undo (⌘Z)" disabled={!$canUndo} onclick={() => editor.send({ type: 'undo' })}>
			↩
		</button>
		<button title="Redo (⇧⌘Z)" disabled={!$canRedo} onclick={() => editor.send({ type: 'redo' })}>
			↪
		</button>
		<button title="Clear all" disabled={!$canUndo && !$canRedo} onclick={() => editor.send({ type: 'clear' })}>
			🗑
		</button>
	</div>
</div>

<style>
	.dock {
		position: absolute;
		bottom: 16px;
		left: 50%;
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: 10px;
		max-width: min(94vw, 980px);
		padding: 10px 14px;
		border-radius: 16px;
		background: var(--panel);
		border: 1px solid var(--panel-border);
		backdrop-filter: blur(14px);
		box-shadow: 0 12px 40px rgb(0 0 0 / 0.45);
	}
	.group {
		display: flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
	}
	.colors {
		max-width: 200px;
	}
	.sep {
		width: 1px;
		align-self: stretch;
		background: var(--panel-border);
	}
	button {
		display: grid;
		place-items: center;
		min-width: 34px;
		height: 34px;
		padding: 4px;
		border-radius: 9px;
		border: 1px solid transparent;
		background: transparent;
		color: var(--text);
		font-size: 15px;
		cursor: pointer;
		transition: background 0.12s, border-color 0.12s;
	}
	button:hover {
		background: rgb(255 255 255 / 0.07);
	}
	button:disabled {
		opacity: 0.35;
		cursor: default;
	}
	button.active,
	button[aria-pressed='true'] {
		background: rgb(255 255 255 / 0.1);
		border-color: var(--accent);
	}
	button.danger[aria-pressed='true'] {
		border-color: #ff4455;
		color: #ff8899;
	}
	.brick-btn {
		min-width: 38px;
	}
	.brick-btn.plate .studs i {
		border-radius: 2px;
	}
	.studs {
		display: grid;
		gap: 2px;
	}
	.studs i {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: currentColor;
		opacity: 0.85;
	}
	.swatch {
		min-width: 20px;
		width: 20px;
		height: 20px;
		border-radius: 6px;
		border: 1px solid rgb(0 0 0 / 0.4);
	}
	.swatch.active {
		outline: 2px solid var(--text);
		outline-offset: 1px;
	}
	.rotated {
		display: inline-block;
		transform: rotate(90deg);
	}
	button :global(span) {
		transition: transform 0.15s;
	}
</style>
