import { useState } from 'react'
import { createHistory, commitHistory, undoHistory, redoHistory } from './history'
import type { ChromeLayout } from './types'

export function useLayoutHistory(initial: ChromeLayout) {
  const [state, setState] = useState(() => createHistory(initial))
  return {
    value: state.present,
    lastValid: state.lastValid,
    commit: (next: ChromeLayout, key: string | null = null) =>
      setState((current) => commitHistory(current, next, key)),
    undo: () => setState(undoHistory),
    redo: () => setState(redoHistory),
    endGroup: () => setState((current) => (current.group ? { ...current, group: null } : current)),
    canUndo: !!state.past.length,
    canRedo: !!state.future.length,
  }
}
