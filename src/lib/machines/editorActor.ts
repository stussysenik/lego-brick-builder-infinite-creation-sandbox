import { createActor } from 'xstate';
import { editorMachine } from './editor.machine';

/**
 * Singleton editor actor. This module is only imported from client-side code
 * (the builder page runs with ssr = false).
 */
export const editor = createActor(editorMachine).start();

// dev console access: __editor.getSnapshot().context
if (import.meta.env.DEV && typeof window !== 'undefined') {
	(window as unknown as Record<string, unknown>).__editor = editor;
}
