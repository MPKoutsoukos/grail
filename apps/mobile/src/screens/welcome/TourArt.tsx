// The animated illustrations on the tour pages. Each one is a small mock-up of the real screen.

import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import Animated, { FadeIn, FadeInDown, FadeInRight } from 'react-native-reanimated'
import { Eyebrow, styles } from '../../ui'
import { alpha, fonts, useTheme } from '../../theme'
import { Icon } from '../../icons'
import { useReveal } from './useReveal'

export function TourFrame({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <View
      style={{
        backgroundColor: colors.inkSurface,
        borderRadius: 22,
        padding: 18,
        gap: 10,
        minHeight: 240,
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {children}
    </View>
  )
}

const SAMPLE = 'The bus idea: a map of every stop, drawn from memory. #book'

/** The current date and time, formatted like a new note's title. */
function nowTitle() {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

/** Page 1: a new note being typed. */
export function WriteArt() {
  const { colors, bodyFont } = useTheme()
  const typed = SAMPLE.slice(0, useReveal(SAMPLE.length, 45, 400))
  const tagStart = typed.indexOf('#book')
  return (
    <TourFrame>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.paper }}>{nowTitle()}</Text>
        <View
          style={[
            styles.row,
            { gap: 5, backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 9, height: 26 },
          ]}
        >
          <Icon.check color={colors.onAccent} size={13} strokeWidth={2.5} />
          <Text style={{ fontFamily: fonts.sansSemi, fontSize: 12, color: colors.onAccent }}>Save</Text>
        </View>
      </View>
      <View
        style={[
          styles.row,
          {
            alignSelf: 'flex-start',
            gap: 5,
            backgroundColor: colors.ink,
            borderRadius: 999,
            paddingHorizontal: 9,
            paddingVertical: 3,
          },
        ]}
      >
        <Icon.read size={11} color={colors.accentLight} />
        <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.paperDimmer }}>
          Gathered into Read
        </Text>
      </View>
      <Text
        style={{ fontFamily: bodyFont, fontSize: 18, lineHeight: 28, color: colors.paper, minHeight: 84 }}
      >
        {tagStart >= 0 ? (
          <>
            {typed.slice(0, tagStart)}
            <Text style={{ color: colors.accentLight }}>{typed.slice(tagStart)}</Text>
          </>
        ) : (
          typed
        )}
        <Text style={{ color: colors.accentLight }}>▍</Text>
      </Text>
    </TourFrame>
  )
}

const FRAGMENTS = [
  { day: '3 Nov', text: 'Saw a fox on the platform at six, unhurried, like it had a ticket.' },
  { day: '', text: 'The bus idea: a map of every stop, drawn from memory.' },
  { day: '12 Nov', text: 'Maybe the map is the book. Each stop, one chapter.' },
]

/** Page 2: notes from different days shown one after another in Read. */
export function ReadArt() {
  const { colors, bodyFont } = useTheme()
  const shown = useReveal(FRAGMENTS.length, 650)
  return (
    <TourFrame>
      <Eyebrow style={{ marginBottom: 2 }}>Read</Eyebrow>
      {FRAGMENTS.slice(0, shown).map((fragment) => (
        <Animated.View
          key={fragment.text}
          entering={FadeInDown.duration(380)}
          style={[styles.row, { alignItems: 'flex-start', gap: 10 }]}
        >
          <Text
            style={{
              width: 44,
              fontFamily: fonts.sans,
              fontSize: 11,
              lineHeight: 26,
              color: colors.accentLight,
            }}
          >
            {fragment.day}
          </Text>
          <Text
            style={{ flex: 1, fontFamily: bodyFont, fontSize: 16.5, lineHeight: 26, color: colors.paper }}
          >
            {fragment.text}
          </Text>
        </Animated.View>
      ))}
    </TourFrame>
  )
}

const TAGGED = [
  { text: 'A map of every stop', tagged: true },
  { text: 'Call the bike shop', tagged: false },
  { text: 'Each stop, one chapter', tagged: true },
  { text: 'Tulips before the frost', tagged: false },
]

/** Page 4: the notes with #book get highlighted, then a #book notebook appears. */
export function TagArt() {
  const { colors } = useTheme()
  const stage = useReveal(2, 900, 600)
  const highlighted = stage >= 1
  return (
    <TourFrame>
      {TAGGED.map((note) => (
        <View
          key={note.text}
          style={[
            styles.row,
            {
              gap: 10,
              borderRadius: 14,
              paddingHorizontal: 12,
              paddingVertical: 9,
              backgroundColor: colors.ink,
              borderWidth: 1.5,
              borderColor: highlighted && note.tagged ? colors.accentLight : 'transparent',
              opacity: highlighted && !note.tagged ? 0.4 : 1,
            },
          ]}
        >
          <Text style={{ flex: 1, fontFamily: fonts.sans, fontSize: 14, color: colors.paper }}>
            {note.text}
          </Text>
          {note.tagged && (
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.accentLight }}>#book</Text>
          )}
        </View>
      ))}
      {stage >= 2 && (
        <Animated.View
          entering={FadeIn.duration(300)}
          style={[
            styles.row,
            {
              alignSelf: 'center',
              gap: 6,
              backgroundColor: alpha(colors.accent, 0.18),
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 6,
              marginTop: 4,
            },
          ]}
        >
          <Icon.hash size={14} color={colors.accentLight} />
          <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: colors.accentLight }}>
            book · 2 notes · its own read
          </Text>
        </Animated.View>
      )}
    </TourFrame>
  )
}

const FILES = [
  { name: '1763460120000.md', icon: 'doc' },
  { name: '1763461980000.md', icon: 'doc' },
  { name: '1763461980000-mf2k.png', icon: 'image' },
  { name: 'grail-settings.json', icon: 'settings' },
] as const

/** Page 5: the files grail writes into the home folder. */
export function FilesArt() {
  const { colors } = useTheme()
  const shown = useReveal(FILES.length, 420)
  return (
    <TourFrame>
      <View style={[styles.row, { gap: 10, marginBottom: 4 }]}>
        <Icon.library color={colors.accentLight} size={20} />
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15, color: colors.paper }}>your folder</Text>
      </View>
      {FILES.slice(0, shown).map((file) => {
        const FileIcon = Icon[file.icon]
        return (
          <Animated.View
            key={file.name}
            entering={FadeInRight.duration(300)}
            style={[styles.row, { gap: 10, paddingLeft: 12 }]}
          >
            <FileIcon color={colors.paperDimmer} size={16} />
            <Text style={{ fontFamily: fonts.mono, fontSize: 12.5, color: colors.paperDim }}>
              {file.name}
            </Text>
          </Animated.View>
        )
      })}
    </TourFrame>
  )
}
