/** Per-frame pointer target. Deliberately NOT in the XState machine — this
 * changes every pointermove; workflow state doesn't. */
export const hover = $state({
	cell: null as { x: number; y: number; z: number } | null
});
