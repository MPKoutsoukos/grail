import { createContext, useContext, type ReactNode } from 'react'
import { DEFAULT_THEME, isLight, type Theme, type ThemeColors } from '@grail/core'

// The same eight theme colours as the desktop app (@grail/core themes).
export type Palette = ThemeColors & { light: boolean; onAccent: string }

export const palette = (t: Theme = DEFAULT_THEME): Palette => ({
  ...t.colors,
  light: isLight(t),
  onAccent: '#fffaf2',
})

export const fonts = {
  serif: 'Newsreader_400Regular',
  serifItalic: 'Newsreader_400Regular_Italic',
  serifMedium: 'Newsreader_500Medium',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemi: 'Inter_600SemiBold',
  mono: 'JetBrainsMono_400Regular',
}

export type ReadingFont = 'serif' | 'sans' | 'mono'
const readFace = (f: ReadingFont) => (f === 'sans' ? fonts.sans : f === 'mono' ? fonts.mono : fonts.serif)

/** Colour with alpha, from a #rrggbb hex. */
export function alpha(hex: string, a: number): string {
  const rgb = parseInt(hex.replace('#', ''), 16)
  return `rgba(${(rgb >> 16) & 255}, ${(rgb >> 8) & 255}, ${rgb & 255}, ${a})`
}

const Ctx = createContext<{ colors: Palette; bodyFont: string }>({ colors: palette(), bodyFont: fonts.serif })
export const useTheme = () => useContext(Ctx)
export function ThemeProvider({
  theme,
  reading,
  children,
}: {
  theme: Theme
  reading: ReadingFont
  children: ReactNode
}) {
  return (
    <Ctx.Provider value={{ colors: palette(theme), bodyFont: readFace(reading) }}>{children}</Ctx.Provider>
  )
}
