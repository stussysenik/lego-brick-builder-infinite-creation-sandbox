import { env } from '$env/dynamic/private';
import { BRICK_TYPES, PALETTE } from '$lib/domain/catalog';

export interface ChatProvider {
	readonly name: string;
	complete(system: string, user: string): Promise<string>;
}

/** Cerebras, Modal, and most inference hosts speak this dialect. */
function openAiCompatible(opts: {
	name: string;
	baseUrl: string;
	apiKey: string;
	model: string;
}): ChatProvider {
	return {
		name: opts.name,
		async complete(system, user) {
			const res = await fetch(`${opts.baseUrl}/chat/completions`, {
				method: 'POST',
				headers: {
					'content-type': 'application/json',
					authorization: `Bearer ${opts.apiKey}`
				},
				body: JSON.stringify({
					model: opts.model,
					messages: [
						{ role: 'system', content: system },
						{ role: 'user', content: user }
					],
					temperature: 0.6,
					max_tokens: 8192
				}),
				signal: AbortSignal.timeout(60_000)
			});
			if (!res.ok) throw new Error(`${opts.name} ${res.status}: ${(await res.text()).slice(0, 200)}`);
			const data = await res.json();
			const content = data?.choices?.[0]?.message?.content;
			if (typeof content !== 'string') throw new Error(`${opts.name}: empty completion`);
			return content;
		}
	};
}

/**
 * Priority order: Cerebras (fast inference) → GLM on Modal → none.
 * Keys live in .env.local; with no keys the route falls back to the mock builder.
 */
export function resolveProviders(): ChatProvider[] {
	const providers: ChatProvider[] = [];
	if (env.CEREBRAS_API_KEY) {
		providers.push(
			openAiCompatible({
				name: 'cerebras',
				baseUrl: env.CEREBRAS_BASE_URL ?? 'https://api.cerebras.ai/v1',
				apiKey: env.CEREBRAS_API_KEY,
				model: env.CEREBRAS_MODEL ?? 'llama-3.3-70b'
			})
		);
	}
	if (env.GLM_MODAL_KEY) {
		providers.push(
			openAiCompatible({
				name: 'glm-modal',
				baseUrl: 'https://api.us-west-2.modal.direct/v1',
				apiKey: env.GLM_MODAL_KEY,
				model: 'zai-org/GLM-5.1-FP8'
			})
		);
	}
	return providers;
}

export const SYSTEM_PROMPT = `You are a master LEGO builder. Design a physical LEGO model for the user's request.

Coordinate system: integer lattice. x/z are stud positions, y is in plates and MUST be a multiple of 3 (every part you may use is one brick = 3 plates tall). y=0 is the ground. A brick at (x,y,z) with rotation r=0 occupies w studs along +x and d studs along +z; r=1 swaps them.

Available brick types (id: w×d studs): ${BRICK_TYPES.filter((t) => t.h === 3)
	.map((t) => `${t.id}`)
	.join(', ')}.
Colors (index: name): ${PALETTE.map((c, i) => `${i}:${c.name}`).join(', ')}.

Rules:
- Bricks must not overlap. Every brick above ground should rest on the layer below it (y decreases by 3 per layer downward).
- Stagger seams between layers like real brickwork so the model is buildable.
- Center the model near x=0, z=0. Keep it under 400 bricks.
- Prefer larger bricks; use hollow shells for big volumes.

Respond with ONLY minified JSON, no prose, no markdown fences:
{"bricks":[{"t":"2x4","c":4,"x":0,"y":0,"z":0,"r":0}, ...]}`;
