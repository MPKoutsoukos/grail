import type { RefObject } from 'react'
import type Svg from 'react-native-svg'

export type Size = { w: number; h: number }

/** Width and height from a PNG header. Drawings from before scenes existed were saved as plain PNGs. */
export function pngSize(bytes: Uint8Array): Size | null {
  const isPng = bytes.length >= 24 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  if (!isPng) return null
  const uint32 = (offset: number) =>
    ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0
  return { w: uint32(16), h: uint32(20) }
}

/** Renders the SVG view to a PNG data URL, or null if that fails or takes more than 3 seconds. */
export async function svgToPng(svg: RefObject<Svg | null>, size: Size): Promise<string | null> {
  const node = svg.current
  if (!node) return null
  try {
    const base64 = await new Promise<string | null>((resolve) => {
      const timeout = setTimeout(() => resolve(null), 3000)
      node.toDataURL(
        (result) => {
          clearTimeout(timeout)
          resolve(result || null)
        },
        { width: Math.round(size.w), height: Math.round(size.h) },
      )
    })
    return base64 ? `data:image/png;base64,${base64}` : null
  } catch {
    return null
  }
}
