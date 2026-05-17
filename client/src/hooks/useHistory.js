import { useCallback, useRef, useState } from 'react'

const MAX_HISTORY = 50

/**
 * Undo/redo history using two stacks.
 *
 * Entry shapes:
 *   { op: 'add',    strokeId, stroke }              — drawing a new stroke
 *   { op: 'update', strokeId, oldStroke, newStroke } — move / resize
 *
 * handleUndo / handleRedo in useCanvas dispatch based on `entry.op`.
 */
export function useHistory() {
  const undoStack = useRef([])
  const redoStack = useRef([])
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const sync = () => {
    setCanUndo(undoStack.current.length > 0)
    setCanRedo(redoStack.current.length > 0)
  }

  /** Push any history entry onto the undo stack and clear redo. */
  const push = useCallback((entry) => {
    redoStack.current = []
    undoStack.current.push(entry)
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift()
    sync()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Pop from undo → push to redo. Returns the entry or null. */
  const undo = useCallback(() => {
    const entry = undoStack.current.pop()
    if (!entry) return null
    redoStack.current.push(entry)
    sync()
    return entry
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Pop from redo → push to undo. Returns the entry or null. */
  const redo = useCallback(() => {
    const entry = redoStack.current.pop()
    if (!entry) return null
    undoStack.current.push(entry)
    sync()
    return entry
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Server rejected the undo — scrub that strokeId from both stacks. */
  const rejectUndo = useCallback((strokeId) => {
    undoStack.current = undoStack.current.filter(e => e.strokeId !== strokeId)
    redoStack.current = redoStack.current.filter(e => e.strokeId !== strokeId)
    sync()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { push, undo, redo, rejectUndo, canUndo, canRedo }
}
