import type { NewBrick } from '$lib/machines/editor.machine';

/** Client side of /api/generate — the server owns provider choice and validation. */
export async function requestGeneration(prompt: string): Promise<NewBrick[]> {
	const res = await fetch('/api/generate', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ prompt })
	});
	if (!res.ok) {
		const body = await res.json().catch(() => null);
		throw new Error(body?.message ?? `Generation failed (${res.status})`);
	}
	const { bricks } = (await res.json()) as { bricks: NewBrick[] };
	return bricks;
}
