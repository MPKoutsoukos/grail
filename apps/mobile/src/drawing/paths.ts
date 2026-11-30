// SVG path data for scene elements. These are worklets so the stroke being drawn (UI thread)
// and the saved strokes (JS thread) use exactly the same code.

import type { SceneElement } from '@grail/core'

export const EMPTY_PATH = 'M0 0'

/** A smooth freehand line through the points (quadratic curves between midpoints). */
function strokePath(points: number[]): string {
  'worklet'
  if (points.length < 2) return EMPTY_PATH
  let path = `M${points[0]} ${points[1]}`
  // A single tap: draw a tiny segment so the round cap shows up as a dot.
  if (points.length === 2) return `${path}L${points[0] + 0.01} ${points[1]}`
  for (let i = 2; i < points.length - 2; i += 2) {
    const midX = (points[i] + points[i + 2]) / 2
    const midY = (points[i + 1] + points[i + 3]) / 2
    path += `Q${points[i]} ${points[i + 1]} ${midX} ${midY}`
  }
  return `${path}L${points[points.length - 2]} ${points[points.length - 1]}`
}

export function elementPath(element: SceneElement): string {
  'worklet'
  const { tool } = element
  if (tool === 'pen' || tool === 'eraser') return strokePath(element.points ?? [])
  if (tool === 'line') {
    const p = element.points ?? []
    return p.length >= 4 ? `M${p[0]} ${p[1]}L${p[2]} ${p[3]}` : EMPTY_PATH
  }

  // rect / ellipse. While dragging up or left the size is negative.
  let x = element.x ?? 0
  let y = element.y ?? 0
  let width = element.width ?? 0
  let height = element.height ?? 0
  if (width < 0) {
    x += width
    width = -width
  }
  if (height < 0) {
    y += height
    height = -height
  }
  if (tool === 'rect') return `M${x} ${y}H${x + width}V${y + height}H${x}Z`

  const rx = width / 2
  const ry = height / 2
  const centerY = y + ry
  return `M${x} ${centerY}A${rx} ${ry} 0 1 0 ${x + width} ${centerY}A${rx} ${ry} 0 1 0 ${x} ${centerY}Z`
}
