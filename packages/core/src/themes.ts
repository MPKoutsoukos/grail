// Colour themes, shared by the phone and desktop apps. The two built-in ones use the xterm 256-colour
// palette, like grailnotebook.com.

export interface ThemeColors {
  ink: string // background
  inkSurface: string // panels: sheets, the sidebar, code blocks
  inkSurface2: string // 1px lines, dividers, pressed states
  paper: string // text
  paperDim: string // secondary text
  paperDimmer: string // hints, placeholders
  accent: string // fills: buttons, selection, the status bar
  accentLight: string // highlighted text: headings, dates, tags, active icons
  link?: string // links (themes made before it existed use accentLight)
}

export interface Theme {
  id: string
  name: string
  colors: ThemeColors
}

export const PRESETS: Theme[] = [
  {
    id: 'terminal',
    name: 'Terminal',
    colors: {
      ink: '#1c1c1c', // xterm 234
      inkSurface: '#262626', // 235
      inkSurface2: '#444444', // 238
      paper: '#d0d0d0', // 252
      paperDim: '#a8a8a8', // 248
      paperDimmer: '#8a8a8a', // 245
      accent: '#87d75f', // 113
      accentLight: '#ffd75f', // 221
      link: '#5fafff', // 75
    },
  },
  {
    id: 'terminal-light',
    name: 'Terminal light',
    colors: {
      ink: '#eeeeee', // 255
      inkSurface: '#e4e4e4', // 254
      inkSurface2: '#bcbcbc', // 250
      paper: '#1c1c1c', // 234
      paperDim: '#4e4e4e', // 239
      paperDimmer: '#808080', // 244
      accent: '#5f8700', // 64
      accentLight: '#875f00', // 94
      link: '#005fd7', // 26
    },
  },
]

export const DEFAULT_THEME: Theme = PRESETS[0]

/** The preset themes of grail 1.1 and earlier, replaced by the terminal themes in 1.2. */
const RETIRED_PRESETS: Record<string, string> = {
  ink: 'terminal',
  reliquary: 'terminal',
  moss: 'terminal',
  midnight: 'terminal',
  vellum: 'terminal-light',
}

/**
 * The theme to use for a saved one: the current version of a preset (saved settings hold a copy of
 * the colours), the replacement for a retired preset, or an imported theme as it is.
 */
export function currentTheme(saved: Theme | undefined): Theme {
  if (!saved?.colors) return DEFAULT_THEME
  const id = RETIRED_PRESETS[saved.id] ?? saved.id
  return PRESETS.find((preset) => preset.id === id) ?? saved
}

/** The colours every theme must have (`link` is optional). */
export const THEME_KEYS: Exclude<keyof ThemeColors, 'link'>[] = [
  'ink',
  'inkSurface',
  'inkSurface2',
  'paper',
  'paperDim',
  'paperDimmer',
  'accent',
  'accentLight',
]

// Rough perceived lightness, used to pick status-bar style and image filters.
export function isLight(theme: Theme): boolean {
  const rgb = parseInt(theme.colors.ink.replace('#', ''), 16)
  return 0.299 * ((rgb >> 16) & 255) + 0.587 * ((rgb >> 8) & 255) + 0.114 * (rgb & 255) > 140
}

const HEX6 = /^#?[0-9a-fA-F]{6}$/

export function parseTheme(raw: string): Theme | null {
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !parsed.colors) return null
    const colors = {} as ThemeColors
    for (const key of [...THEME_KEYS, 'link' as const]) {
      const color = parsed.colors[key]
      if (key === 'link' && color === undefined) continue
      if (typeof color !== 'string' || !HEX6.test(color)) return null
      colors[key] = color.startsWith('#') ? color : `#${color}`
    }
    return {
      id: typeof parsed.id === 'string' ? parsed.id : 'custom',
      name: typeof parsed.name === 'string' ? parsed.name : 'Imported',
      colors,
    }
  } catch {
    return null
  }
}
