import { createContext, useContext, type ReactNode } from 'react'
import { DEFAULT_THEME, isLight, type Theme, type ThemeColors } from '@grail/core'

// The theme colours (@grail/core themes.ts) plus a few derived ones.
export type Palette = Required<ThemeColors> & { light: boolean; onAccent: string }

const luminance = (hex: string) => {
  const rgb = parseInt(hex.replace('#', ''), 16)
  return 0.299 * ((rgb >> 16) & 255) + 0.587 * ((rgb >> 8) & 255) + 0.114 * (rgb & 255)
}

export const palette = (theme: Theme = DEFAULT_THEME): Palette => ({
  ...theme.colors,
  link: theme.colors.link ?? theme.colors.accentLight,
  light: isLight(theme),
  // Text on an accent fill: dark on a light accent (the terminal green), light on a dark one.
  onAccent: luminance(theme.colors.accent) > 140 ? '#1c1c1c' : '#eeeeee',
})

// The UI is monospace throughout, like grailnotebook.com. Newsreader is the wordmark's face and one of
// the reading fonts.
export const fonts = {
  mono: 'JetBrainsMono_400Regular',
  monoItalic: 'JetBrainsMono_400Regular_Italic',
  monoBold: 'JetBrainsMono_700Bold',
  serif: 'Newsreader_400Regular',
  serifItalic: 'Newsreader_400Regular_Italic',
  serifBold: 'Newsreader_500Medium',
}

export type ReadingFont = 'serif' | 'sans' | 'mono'

/** The font family for each style of the reading font (note text). */
export type BodyFonts = { regular: string; bold: string; italic: string }

const READING_FONTS: Record<ReadingFont, BodyFonts> = {
  mono: { regular: fonts.mono, bold: fonts.monoBold, italic: fonts.monoItalic },
  serif: { regular: fonts.serif, bold: fonts.serifBold, italic: fonts.serifItalic },
  // The phone's own sans-serif (Roboto on most Android phones), which has the weights built in.
  sans: { regular: 'sans-serif', bold: 'sans-serif-medium', italic: 'sans-serif' },
}

/** Colour with alpha, from a #rrggbb hex. */
export function alpha(hex: string, a: number): string {
  const rgb = parseInt(hex.replace('#', ''), 16)
  return `rgba(${(rgb >> 16) & 255}, ${(rgb >> 8) & 255}, ${rgb & 255}, ${a})`
}

const Ctx = createContext<{ colors: Palette; body: BodyFonts }>({
  colors: palette(),
  body: READING_FONTS.mono,
})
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
    <Ctx.Provider value={{ colors: palette(theme), body: READING_FONTS[reading] ?? READING_FONTS.mono }}>
      {children}
    </Ctx.Provider>
  )
}
