import { useCallback, useState } from "react";

type H<T> = { past: T[]; present: T; future: T[] };

/** Undo/redo stack. `commit` records a step; `replace` edits the current step (live drags). */
export function useHistory<T>(init: () => T) {
  const [h, setH] = useState<H<T>>(() => ({ past: [], present: init(), future: [] }));
  const commit = useCallback((next: T | ((p: T) => T)) => {
    setH((s) => {
      const v = typeof next === "function" ? (next as (p: T) => T)(s.present) : next;
      return { past: [...s.past, s.present].slice(-100), present: v, future: [] };
    });
  }, []);
  const replace = useCallback((next: T | ((p: T) => T)) => {
    setH((s) => ({ ...s, present: typeof next === "function" ? (next as (p: T) => T)(s.present) : next }));
  }, []);
  const checkpoint = useCallback(() => {
    setH((s) => ({ past: [...s.past, s.present].slice(-100), present: s.present, future: [] }));
  }, []);
  const undo = useCallback(() => {
    setH((s) => {
      const prev = s.past[s.past.length - 1];
      if (prev === undefined) return s;
      return { past: s.past.slice(0, -1), present: prev, future: [s.present, ...s.future] };
    });
  }, []);
  const redo = useCallback(() => {
    setH((s) => {
      const next = s.future[0];
      if (next === undefined) return s;
      return { past: [...s.past, s.present], present: next, future: s.future.slice(1) };
    });
  }, []);
  const reset = useCallback((v: T) => setH({ past: [], present: v, future: [] }), []);
  return { doc: h.present, commit, replace, checkpoint, undo, redo, reset, canUndo: h.past.length > 0, canRedo: h.future.length > 0 };
}
