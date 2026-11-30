// The stroke being drawn never goes through React: the gesture worklet adds points to a shared
// value on the UI thread and Reanimated passes the path straight to the native SVG view, so the
// line keeps up with the finger. Only the finished stroke is handed to `onFinish` on the JS thread.

import { useEffect } from 'react'
import { usePanGesture } from 'react-native-gesture-handler'
import { useAnimatedProps, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { DRAWING_PAPER, type SceneElement, type Tool } from '@grail/core'
import { EMPTY_PATH, elementPath } from './paths'

export function useDrawGesture({
  fit,
  tool,
  color,
  strokeWidth,
  onFinish,
}: {
  /** Where the scene sits on screen; touches are converted to scene coordinates with it. */
  fit: { x: number; y: number; scale: number } | null
  tool: Tool
  color: string
  strokeWidth: number
  onFinish: (element: SceneElement) => void
}) {
  const draft = useSharedValue<SceneElement | null>(null)
  const offsetX = useSharedValue(0)
  const offsetY = useSharedValue(0)
  const scale = useSharedValue(1)
  const toolValue = useSharedValue<Tool>(tool)
  const colorValue = useSharedValue(color)
  const widthValue = useSharedValue(strokeWidth)

  useEffect(() => {
    if (!fit) return
    offsetX.value = fit.x
    offsetY.value = fit.y
    scale.value = fit.scale
  }, [fit, offsetX, offsetY, scale])
  useEffect(() => {
    toolValue.value = tool
    colorValue.value = color
    widthValue.value = strokeWidth
  }, [tool, color, strokeWidth, toolValue, colorValue, widthValue])

  const draftProps = useAnimatedProps(() => {
    const element = draft.value
    return { d: element ? elementPath(element) : EMPTY_PATH }
  })

  const finish = (element: SceneElement) => {
    onFinish(element)
    // Clear the draft on the next frame, once the finished stroke is drawn, so nothing flickers.
    requestAnimationFrame(() => {
      draft.value = null
    })
  }

  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    onBegin: (e) => {
      'worklet'
      const x = (e.x - offsetX.value) / scale.value
      const y = (e.y - offsetY.value) / scale.value
      const current = toolValue.value
      const base = {
        id: 'draft',
        tool: current,
        stroke: current === 'eraser' ? DRAWING_PAPER : colorValue.value,
        strokeWidth: widthValue.value,
      }
      if (current === 'pen' || current === 'eraser') draft.value = { ...base, points: [x, y] }
      else if (current === 'line') draft.value = { ...base, points: [x, y, x, y] }
      else draft.value = { ...base, x, y, width: 0, height: 0 }
    },
    onUpdate: (e) => {
      'worklet'
      const x = (e.x - offsetX.value) / scale.value
      const y = (e.y - offsetY.value) / scale.value
      draft.modify((element) => {
        'worklet'
        if (!element) return element
        if (element.tool === 'pen' || element.tool === 'eraser') {
          const points = element.points!
          const dx = x - points[points.length - 2]
          const dy = y - points[points.length - 1]
          if (dx * dx + dy * dy > 1.2) points.push(x, y) // skip sub-pixel jitter
        } else if (element.tool === 'line') {
          element.points![2] = x
          element.points![3] = y
        } else {
          element.width = x - (element.x ?? 0)
          element.height = y - (element.y ?? 0)
        }
        return element
      })
    },
    onFinalize: () => {
      'worklet'
      const element = draft.value
      if (element)
        scheduleOnRN(finish, { ...element, points: element.points ? [...element.points] : undefined })
    },
  })

  return { pan, draftProps }
}
