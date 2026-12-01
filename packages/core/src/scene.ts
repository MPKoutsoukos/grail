// A drawing's editable vector scene (`<id>.scene.json`), shared by the desktop
// (Konva) and phone (react-native-svg) canvases. Coordinates are in the scene's own space
// (`width` × `height`); each device scales the whole scene to fit its screen,
// so a drawing made on a phone looks the same on a wide desktop and back.

export type Tool = 'pen' | 'eraser' | 'line' | 'rect' | 'ellipse'

export interface SceneElement {
  id: string
  tool: Tool
  stroke: string
  strokeWidth: number
  points?: number[] // pen / eraser / line: x0, y0, x1, y1, …
  x?: number
  y?: number // rect / ellipse: top-left
  width?: number
  height?: number
}

export interface Scene {
  /** The scene's size. Missing in drawings from before it was recorded. */
  width?: number
  height?: number
  /** An image to trace over (data URL), stretched to the scene. */
  background?: string
  elements: SceneElement[]
}

// The canvas: the terminal theme's background, #1c1c1c.
export const DRAWING_PAPER = '#1c1c1c'
// Pen colours from the xterm palette: grey, gold, green, blue, red, purple.
export const DRAWING_COLORS = ['#d0d0d0', '#ffd75f', '#87d75f', '#5fafff', '#ff5f5f', '#d787ff']
export const DRAWING_SIZES = [2, 4, 8, 16]

export function parseScene(raw: string | null): Scene | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<Scene>
    return {
      width: parsed.width,
      height: parsed.height,
      background: parsed.background,
      elements: Array.isArray(parsed.elements) ? parsed.elements : [],
    }
  } catch {
    return null
  }
}

/**
 * The scene's size: recorded, or for older drawings (sized by whatever window
 * they were drawn in) the smallest box holding everything, at least the view.
 */
export function sceneSize(scene: Scene, view: { w: number; h: number }): { w: number; h: number } {
  if (scene.width && scene.height) return { w: scene.width, h: scene.height }
  let w = view.w,
    h = view.h
  for (const element of scene.elements) {
    const pad = element.strokeWidth
    if (element.points) {
      for (let i = 0; i < element.points.length; i += 2) {
        w = Math.max(w, element.points[i] + pad)
        h = Math.max(h, element.points[i + 1] + pad)
      }
    } else {
      w = Math.max(w, (element.x ?? 0) + (element.width ?? 0) + pad)
      h = Math.max(h, (element.y ?? 0) + (element.height ?? 0) + pad)
    }
  }
  return { w: Math.round(w), h: Math.round(h) }
}

/** Uniform scale + centring offset that fits the scene inside the view. */
export function fitScene(scene: { w: number; h: number }, view: { w: number; h: number }) {
  const scale = Math.min(view.w / scene.w, view.h / scene.h)
  return { scale, x: (view.w - scene.w * scale) / 2, y: (view.h - scene.h * scale) / 2 }
}

/** Shapes dragged up-left have negative sizes; store them normalised. */
export function normalizeElement(el: SceneElement): SceneElement {
  if (el.width === undefined || el.height === undefined) return el
  let { x = 0, y = 0, width, height } = el
  if (width < 0) {
    x += width
    width = -width
  }
  if (height < 0) {
    y += height
    height = -height
  }
  return { ...el, x, y, width, height }
}

export const newElementId = () => Math.random().toString(36).slice(2)
