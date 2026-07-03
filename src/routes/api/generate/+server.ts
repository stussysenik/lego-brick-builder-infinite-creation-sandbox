import { error, json } from '@sveltejs/kit';
import { isKnownType, PALETTE } from '$lib/domain/catalog';
import { mockBuild } from '$lib/server/mockBuilder';
import { resolveProviders, SYSTEM_PROMPT } from '$lib/server/llm';
import type { Brick, Rotation } from '$lib/domain/types';
import type { RequestHandler } from './$types';

const MAX_BRICKS = 2000;
const BOUND = 128;

interface RawBrick {
	t?: unknown;
	c?: unknown;
	x?: unknown;
	y?: unknown;
	z?: unknown;
	r?: unknown;
}

/** LLM output is untrusted — validate shape, clamp coordinates, drop garbage. */
function sanitize(raw: unknown): Omit<Brick, 'id'>[] {
	const list = Array.isArray((raw as { bricks?: unknown })?.bricks)
		? ((raw as { bricks: RawBrick[] }).bricks as RawBrick[])
		: [];
	const out: Omit<Brick, 'id'>[] = [];
	for (const b of list.slice(0, MAX_BRICKS)) {
		const type = String(b.t ?? '');
		const color = Number(b.c);
		const x = Number(b.x);
		const y = Number(b.y);
		const z = Number(b.z);
		if (!isKnownType(type)) continue;
		if (![x, y, z].every((n) => Number.isInteger(n))) continue;
		if (Math.abs(x) > BOUND || Math.abs(z) > BOUND || y < 0 || y > 300) continue;
		out.push({
			type,
			color: Number.isInteger(color) && color >= 0 && color < PALETTE.length ? color : 0,
			x,
			y,
			z,
			rot: (Number(b.r) === 1 ? 1 : 0) as Rotation
		});
	}
	return out;
}

/** Models love to wrap JSON in prose or fences — extract the outermost object. */
function extractJson(text: string): unknown {
	const start = text.indexOf('{');
	const end = text.lastIndexOf('}');
	if (start === -1 || end <= start) throw new Error('No JSON in completion');
	return JSON.parse(text.slice(start, end + 1));
}

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json().catch(() => null);
	const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
	if (!prompt || prompt.length > 2000) error(400, 'prompt must be a non-empty string under 2000 chars');

	const failures: string[] = [];
	for (const provider of resolveProviders()) {
		try {
			const completion = await provider.complete(SYSTEM_PROMPT, prompt);
			const bricks = sanitize(extractJson(completion));
			if (bricks.length === 0) throw new Error('no valid bricks in completion');
			return json({ bricks, provider: provider.name });
		} catch (e) {
			failures.push(`${provider.name}: ${e instanceof Error ? e.message : String(e)}`);
		}
	}

	// No keys configured (or every provider failed) → deterministic local builder.
	const bricks = mockBuild(prompt).map(({ id: _id, ...rest }) => rest);
	return json({ bricks, provider: 'mock', failures: failures.length ? failures : undefined });
};
