import { memo, useMemo, type ReactNode } from 'react'
import { G, Mask, Path, Rect } from 'react-native-svg'
import type { SceneElement } from '@grail/core'
import { elementPath } from './paths'

const ElementPath = memo(function ElementPath({
  element,
  stroke,
}: {
  element: SceneElement
  stroke?: string
}) {
  const path = useMemo(() => elementPath(element), [element])
  return (
    <Path
      d={path}
      fill="none"
      stroke={stroke ?? element.stroke}
      strokeWidth={element.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
})

/**
 * The finished elements of a scene. Eraser strokes are masks rather than paint: each run of
 * eraser strokes hides everything drawn before it (so a background image shows through),
 * but not what is drawn after it.
 */
export function SceneLayers({
  elements,
  width,
  height,
}: {
  elements: SceneElement[]
  width: number
  height: number
}) {
  let content: ReactNode[] = []
  let i = 0
  while (i < elements.length) {
    if (elements[i].tool !== 'eraser') {
      content.push(<ElementPath key={elements[i].id} element={elements[i]} />)
      i++
      continue
    }
    const erasers: SceneElement[] = []
    while (i < elements.length && elements[i].tool === 'eraser') erasers.push(elements[i++])
    const maskId = `erase-${erasers[0].id}`
    content = [
      <Mask
        key={`${maskId}-mask`}
        id={maskId}
        maskUnits="userSpaceOnUse"
        x={0}
        y={0}
        width={width}
        height={height}
      >
        <Rect x={0} y={0} width={width} height={height} fill="white" />
        {erasers.map((eraser) => (
          <ElementPath key={eraser.id} element={eraser} stroke="black" />
        ))}
      </Mask>,
      <G key={maskId} mask={`url(#${maskId})`}>
        {content}
      </G>,
    ]
  }
  return <>{content}</>
}
