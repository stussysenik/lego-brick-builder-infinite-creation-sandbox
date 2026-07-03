<script lang="ts">
	import { useSelector } from '@xstate/svelte';
	import { editor } from '$lib/machines/editorActor';
	import { PALETTE } from '$lib/domain/catalog';
	import { bomToCsv, bomToWantedListXml, bricklinkUrl, deriveBom } from '$lib/domain/bom';

	const bricksMap = useSelector(editor, (s) => s.context.data.bricks);
	const generating = useSelector(editor, (s) => s.matches({ assist: 'generating' }));
	const importing = useSelector(editor, (s) => s.matches({ assist: 'importing' }));
	const error = useSelector(editor, (s) => s.context.error);
	const dropped = useSelector(editor, (s) => s.context.dropped);

	let prompt = $state('');
	let fileInput = $state<HTMLInputElement>();

	const bom = $derived(deriveBom($bricksMap.values()));
	const total = $derived($bricksMap.size);
	const busy = $derived($generating || $importing);

	function generate(): void {
		const p = prompt.trim();
		if (!p || busy) return;
		editor.send({ type: 'generate', prompt: p });
	}

	function onFile(e: Event): void {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (file) editor.send({ type: 'importFile', file });
		if (fileInput) fileInput.value = '';
	}

	function download(name: string, mime: string, text: string): void {
		const url = URL.createObjectURL(new Blob([text], { type: mime }));
		const a = document.createElement('a');
		a.href = url;
		a.download = name;
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<aside class="panel">
	<section>
		<h2>Generate</h2>
		<textarea
			bind:value={prompt}
			name="prompt"
			aria-label="Describe what to build"
			rows="2"
			placeholder="a red heart, a castle tower, a rainbow pyramid…"
			onkeydown={(e) => {
				if (e.key === 'Enter' && !e.shiftKey) {
					e.preventDefault();
					generate();
				}
			}}
		></textarea>
		<div class="row">
			<button class="primary" disabled={busy || !prompt.trim()} onclick={generate}>
				{$generating ? 'Building…' : 'Generate bricks'}
			</button>
			<button disabled={busy} onclick={() => fileInput?.click()}>
				{$importing ? 'Voxelizing…' : 'Import 3D model'}
			</button>
			<input
				bind:this={fileInput}
				type="file"
				accept=".glb,.gltf,model/gltf-binary"
				hidden
				onchange={onFile}
			/>
		</div>
		{#if $error}
			<p class="note error" role="alert">
				{$error}
				<button class="link" onclick={() => editor.send({ type: 'error.dismiss' })}>dismiss</button>
			</p>
		{:else if $dropped > 0}
			<p class="note">
				{$dropped} colliding {$dropped === 1 ? 'brick' : 'bricks'} skipped
				<button class="link" onclick={() => editor.send({ type: 'error.dismiss' })}>ok</button>
			</p>
		{/if}
	</section>

	<section class="parts">
		<h2>Parts <span class="count">{total} {total === 1 ? 'piece' : 'pieces'}</span></h2>
		{#if bom.length === 0}
			<p class="note">Click the baseplate to place your first brick.</p>
		{:else}
			<ul>
				{#each bom as line (line.typeId + '/' + line.color)}
					<li>
						<span class="chip" style:background={PALETTE[line.color].hex}></span>
						<a href={bricklinkUrl(line)} target="_blank" rel="noreferrer" title="Source on BrickLink">
							{line.name}
						</a>
						<span class="qty">×{line.count}</span>
					</li>
				{/each}
			</ul>
			<div class="row">
				<button onclick={() => download('lego-parts.csv', 'text/csv', bomToCsv(bom))}>
					CSV
				</button>
				<button
					onclick={() =>
						download('bricklink-wanted-list.xml', 'application/xml', bomToWantedListXml(bom))}
					title="Upload at bricklink.com → Want → Upload"
				>
					BrickLink list
				</button>
			</div>
		{/if}
	</section>
</aside>

<style>
	.panel {
		position: absolute;
		top: 16px;
		right: 16px;
		width: 264px;
		max-height: calc(100dvh - 120px);
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 14px;
		border-radius: 16px;
		background: var(--panel);
		border: 1px solid var(--panel-border);
		backdrop-filter: blur(14px);
		box-shadow: 0 12px 40px rgb(0 0 0 / 0.45);
		overflow: hidden;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-height: 0;
	}
	h2 {
		margin: 0;
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-dim);
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.count {
		font-weight: 500;
		text-transform: none;
		letter-spacing: 0;
	}
	textarea {
		resize: none;
		padding: 8px 10px;
		border-radius: 10px;
		border: 1px solid var(--panel-border);
		background: rgb(0 0 0 / 0.25);
		color: var(--text);
		font: inherit;
		font-size: 13px;
	}
	textarea:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -1px;
	}
	.row {
		display: flex;
		gap: 6px;
	}
	button {
		flex: 1;
		padding: 7px 10px;
		border-radius: 9px;
		border: 1px solid var(--panel-border);
		background: rgb(255 255 255 / 0.06);
		color: var(--text);
		font: inherit;
		font-size: 12.5px;
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		background: rgb(255 255 255 / 0.12);
	}
	button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	button.primary {
		background: var(--accent);
		border-color: transparent;
		color: #fff;
		font-weight: 600;
	}
	button.primary:hover:not(:disabled) {
		background: var(--accent-hover);
	}
	.note {
		margin: 0;
		font-size: 12px;
		color: var(--text-dim);
	}
	.note.error {
		color: #ff8899;
	}
	.link {
		all: unset;
		cursor: pointer;
		text-decoration: underline;
		margin-left: 4px;
	}
	.parts ul {
		margin: 0;
		padding: 0;
		list-style: none;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.parts li {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 12.5px;
	}
	.parts a {
		color: var(--text);
		text-decoration: none;
		flex: 1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.parts a:hover {
		text-decoration: underline;
	}
	.chip {
		width: 12px;
		height: 12px;
		border-radius: 4px;
		border: 1px solid rgb(0 0 0 / 0.4);
		flex-shrink: 0;
	}
	.qty {
		color: var(--text-dim);
		font-variant-numeric: tabular-nums;
	}
</style>
