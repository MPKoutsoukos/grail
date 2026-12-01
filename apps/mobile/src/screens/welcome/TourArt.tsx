// The animated illustrations on the tour pages. Each one is a small mock-up of the real screen, in a
// bordered block like the terminal snippets on grailnotebook.com.

import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import Animated, { FadeIn, FadeInDown, FadeInRight } from 'react-native-reanimated'
import { styles } from '../../ui'
import { fonts, useTheme } from '../../theme'
import { useReveal } from './useReveal'

export function TourFrame({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <View
      style={{
        backgroundColor: colors.inkSurface,
        borderWidth: 1,
        borderColor: colors.inkSurface2,
        padding: 16,
        gap: 8,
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
  const { colors, body } = useTheme()
  const typed = SAMPLE.slice(0, useReveal(SAMPLE.length, 45, 400))
  const tagStart = typed.indexOf('#book')
  return (
    <TourFrame>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={[styles.text, { fontFamily: fonts.monoBold, color: colors.paper }]}>{nowTitle()}</Text>
        <Text
          style={[
            styles.small,
            {
              fontFamily: fonts.monoBold,
              color: colors.onAccent,
              backgroundColor: colors.accent,
              paddingHorizontal: 8,
              paddingVertical: 2,
            },
          ]}
        >
          save
        </Text>
      </View>
      <Text style={[styles.small, { color: colors.paperDimmer }]}>gathered into Read</Text>
      <Text
        style={{ fontFamily: body.regular, fontSize: 15, lineHeight: 24, color: colors.paper, minHeight: 84 }}
      >
        {tagStart >= 0 ? (
          <>
            {typed.slice(0, tagStart)}
            <Text style={{ color: colors.accentLight }}>{typed.slice(tagStart)}</Text>
          </>
        ) : (
          typed
        )}
        <Text style={{ color: colors.accent }}>▍</Text>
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
  const { colors, body } = useTheme()
  const shown = useReveal(FRAGMENTS.length, 650)
  return (
    <TourFrame>
      <Text style={[styles.text, { fontFamily: fonts.monoBold, color: colors.accentLight }]}>## read</Text>
      {FRAGMENTS.slice(0, shown).map((fragment) => (
        <Animated.View key={fragment.text} entering={FadeInDown.duration(380)}>
          {fragment.day ? (
            <Text style={[styles.small, { color: colors.accentLight }]}>{fragment.day}</Text>
          ) : null}
          <Text style={{ fontFamily: body.regular, fontSize: 14, lineHeight: 22, color: colors.paper }}>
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
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderWidth: 1,
              borderColor: highlighted && note.tagged ? colors.accentLight : colors.inkSurface2,
              opacity: highlighted && !note.tagged ? 0.4 : 1,
            },
          ]}
        >
          <Text style={[styles.text, { flex: 1, color: colors.paper }]}>{note.text}</Text>
          {note.tagged && <Text style={[styles.small, { color: colors.accentLight }]}>#book</Text>}
        </View>
      ))}
      {stage >= 2 && (
        <Animated.Text
          entering={FadeIn.duration(300)}
          style={[styles.text, { color: colors.accentLight, marginTop: 4 }]}
        >
          #book · 2 notes · its own read
        </Animated.Text>
      )}
    </TourFrame>
  )
}

const FILES = ['1763460120000.md', '1763461980000.md', '1763461980000-mf2k.png', 'grail-settings.json']

/** Page 5: the files grail writes into the home folder, as `ls` would list them. */
export function FilesArt() {
  const { colors } = useTheme()
  const shown = useReveal(FILES.length, 420)
  return (
    <TourFrame>
      <Text style={[styles.text, { color: colors.paper }]}>
        <Text style={{ color: colors.accent }}>$ </Text>ls ~/grail
      </Text>
      {FILES.slice(0, shown).map((file) => (
        <Animated.Text
          key={file}
          entering={FadeInRight.duration(300)}
          style={[styles.text, { color: colors.paperDim }]}
        >
          {file}
        </Animated.Text>
      ))}
    </TourFrame>
  )
}
