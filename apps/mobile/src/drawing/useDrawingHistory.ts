import { useCallback, useRef, useState } from 'react'
import type { SceneElement } from '@grail/core'

/** Undo history for a drawing: every state of the element list, and where we are in it. */
export function useDrawingHistory() {
  const [history, setHistory] = useState<SceneElement[][]>([[]])
  const [step, setStep] = useState(0)
  // The pan gesture can hold on to an older render's `add`, so it reads the position from a ref.
  const stepRef = useRef(0)

  const goTo = useCallback((next: number) => {
    stepRef.current = next
    setStep(next)
  }, [])
  const reset = useCallback(
    (elements: SceneElement[]) => {
      setHistory([elements])
      goTo(0)
    },
    [goTo],
  )
  const push = (update: (current: SceneElement[]) => SceneElement[]) => {
    const at = stepRef.current
    setHistory((states) => [...states.slice(0, at + 1), update(states[at])])
    goTo(at + 1)
  }

  const canUndo = step > 0
  const canRedo = step < history.length - 1
  return {
    elements: history[step],
    canUndo,
    canRedo,
    reset,
    add: (element: SceneElement) => push((current) => [...current, element]),
    clear: () => push(() => []),
    undo: () => canUndo && goTo(step - 1),
    redo: () => canRedo && goTo(step + 1),
  }
}
