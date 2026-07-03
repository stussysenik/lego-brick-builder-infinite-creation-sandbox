import { assign, fromPromise, setup } from 'xstate';
import { applyOp, emptyData, invert, placeableSubset } from '$lib/domain/commands';
import { canPlace } from '$lib/domain/grid';
import { requestGeneration } from '$lib/ai/client';
import type { Brick, BrickTypeId, EditorData, Op, Rotation } from '$lib/domain/types';

export type NewBrick = Omit<Brick, 'id'>;

export interface EditorContext {
	data: EditorData;
	undoStack: Op[];
	redoStack: Op[];
	nextId: number;
	selectedType: BrickTypeId;
	selectedColor: number;
	rotation: Rotation;
	error: string | null;
	/** bricks dropped from the last batch because they collided */
	dropped: number;
}

export type EditorEvent =
	| { type: 'place'; x: number; y: number; z: number }
	| { type: 'erase'; id: number }
	| { type: 'undo' }
	| { type: 'redo' }
	| { type: 'clear' }
	| { type: 'select.type'; id: BrickTypeId }
	| { type: 'select.color'; color: number }
	| { type: 'rotate' }
	| { type: 'tool.build' }
	| { type: 'tool.erase' }
	| { type: 'tool.toggle' }
	| { type: 'generate'; prompt: string }
	| { type: 'importFile'; file: File }
	| { type: 'error.dismiss' };

/** Applies an op and threads the undo/redo bookkeeping. */
const commit = (ctx: EditorContext, op: Op): Partial<EditorContext> => ({
	data: applyOp(ctx.data, op),
	undoStack: [...ctx.undoStack, op],
	redoStack: []
});

/** Assigns ids to a raw batch, drops collisions, commits the rest as one undoable op. */
function commitBatch(ctx: EditorContext, batch: readonly NewBrick[]): Partial<EditorContext> {
	let id = ctx.nextId;
	const withIds = batch.map((b) => ({ ...b, id: id++ }));
	const ok = placeableSubset(ctx.data, withIds);
	if (ok.length === 0) return { dropped: withIds.length, error: withIds.length ? 'Nothing fit on the board' : 'The result was empty' };
	return { ...commit(ctx, { kind: 'place', bricks: ok }), nextId: id, dropped: withIds.length - ok.length };
}

export const editorMachine = setup({
	types: {
		context: {} as EditorContext,
		events: {} as EditorEvent
	},
	actors: {
		generate: fromPromise<NewBrick[], { prompt: string }>(({ input }) =>
			requestGeneration(input.prompt)
		),
		importGlb: fromPromise<NewBrick[], { file: File }>(async ({ input }) => {
			const { voxelizeGlb } = await import('$lib/import/voxelize');
			return voxelizeGlb(input.file);
		})
	}
}).createMachine({
	id: 'editor',
	context: {
		data: emptyData(),
		undoStack: [],
		redoStack: [],
		nextId: 1,
		selectedType: '2x4',
		selectedColor: 4,
		rotation: 0,
		error: null,
		dropped: 0
	},
	type: 'parallel',
	states: {
		tool: {
			initial: 'build',
			states: {
				build: { on: { 'tool.erase': 'erase', 'tool.toggle': 'erase' } },
				erase: { on: { 'tool.build': 'build', 'tool.toggle': 'build' } }
			}
		},
		assist: {
			initial: 'idle',
			states: {
				idle: {
					on: {
						generate: 'generating',
						importFile: 'importing'
					}
				},
				generating: {
					invoke: {
						src: 'generate',
						input: ({ event }) => {
							if (event.type !== 'generate') throw new Error('unreachable');
							return { prompt: event.prompt };
						},
						onDone: {
							target: 'idle',
							actions: assign(({ context, event }) => commitBatch(context, event.output))
						},
						onError: {
							target: 'idle',
							actions: assign({
								error: ({ event }) =>
									event.error instanceof Error ? event.error.message : 'Generation failed'
							})
						}
					}
				},
				importing: {
					invoke: {
						src: 'importGlb',
						input: ({ event }) => {
							if (event.type !== 'importFile') throw new Error('unreachable');
							return { file: event.file };
						},
						onDone: {
							target: 'idle',
							actions: assign(({ context, event }) => commitBatch(context, event.output))
						},
						onError: {
							target: 'idle',
							actions: assign({
								error: ({ event }) =>
									event.error instanceof Error ? event.error.message : 'Import failed'
							})
						}
					}
				}
			}
		}
	},
	on: {
		place: {
			actions: assign(({ context, event }) => {
				const brick: Brick = {
					id: context.nextId,
					type: context.selectedType,
					color: context.selectedColor,
					x: event.x,
					y: event.y,
					z: event.z,
					rot: context.rotation
				};
				if (!canPlace(context.data.occ, brick)) return {};
				return { ...commit(context, { kind: 'place', bricks: [brick] }), nextId: context.nextId + 1 };
			})
		},
		erase: {
			actions: assign(({ context, event }) => {
				const brick = context.data.bricks.get(event.id);
				if (!brick) return {};
				return commit(context, { kind: 'remove', bricks: [brick] });
			})
		},
		undo: {
			actions: assign(({ context }) => {
				const op = context.undoStack.at(-1);
				if (!op) return {};
				return {
					data: applyOp(context.data, invert(op)),
					undoStack: context.undoStack.slice(0, -1),
					redoStack: [...context.redoStack, op]
				};
			})
		},
		redo: {
			actions: assign(({ context }) => {
				const op = context.redoStack.at(-1);
				if (!op) return {};
				return {
					data: applyOp(context.data, op),
					undoStack: [...context.undoStack, op],
					redoStack: context.redoStack.slice(0, -1)
				};
			})
		},
		clear: {
			actions: assign(({ context }) => {
				if (context.data.bricks.size === 0) return {};
				return commit(context, { kind: 'remove', bricks: [...context.data.bricks.values()] });
			})
		},
		'select.type': { actions: assign({ selectedType: ({ event }) => event.id }) },
		'select.color': { actions: assign({ selectedColor: ({ event }) => event.color }) },
		rotate: { actions: assign({ rotation: ({ context }) => (context.rotation === 0 ? 1 : 0) }) },
		'error.dismiss': { actions: assign({ error: null, dropped: 0 }) }
	}
});
