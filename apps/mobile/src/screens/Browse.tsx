import { useCallback, useMemo, useState } from 'react'
import { SectionList, Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { excerpt, isDeleted, matchesText, noteKind, type Note } from '@grail/core'
import { Empty, Eyebrow, Header, Press, SearchField } from '../ui'
import { fonts, useTheme } from '../theme'
import { Icon } from '../icons'
import { EnvMark } from '../env'
import { NoteRow, ago } from './NoteRow'

const DAY = 86_400_000

/**
 * The "echo" at the top of Browse: a dated note at least a week old. Notes written on the same day
 * of the month as today come first. The pick only changes once a day; `shuffle` picks another.
 */
function pickEcho(notes: Note[], shuffle: number): Note | null {
  const now = new Date()
  const older = notes.filter(
    (note) =>
      noteKind(note) === 'timeline' &&
      !isDeleted(note) &&
      note.body.trim() &&
      now.getTime() - note.created > 7 * DAY,
  )
  if (!older.length) return null
  const sameDay = older.filter((note) => new Date(note.created).getDate() === now.getDate())
  const pool = sameDay.length ? sameDay : older
  return pool[(Math.floor(Date.now() / DAY) + shuffle) % pool.length]
}

/** Section title for a date: Today, Yesterday, This week, This month, or the month and year. */
function dateGroup(time: number): string {
  const date = new Date(time)
  const now = new Date()
  const localDay = (d: Date) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / DAY)
  const daysAgo = localDay(now) - localDay(date)
  if (daysAgo === 0) return 'Today'
  if (daysAgo === 1) return 'Yesterday'
  if (daysAgo < 7) return 'This week'
  if (date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) return 'This month'
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

export function BrowseScreen({
  notes,
  removedIds,
  echoes,
  onOpen,
  header,
}: {
  notes: Note[]
  removedIds: Set<string>
  echoes: boolean
  onOpen: (note: Note) => void
  header: React.ReactNode
}) {
  const { colors } = useTheme()
  const [query, setQuery] = useState('')
  const [shuffle, setShuffle] = useState(0)
  const matching = useMemo(() => notes.filter((note) => matchesText(note, query)), [notes, query])
  const visibleCount = useMemo(() => notes.filter((note) => !isDeleted(note)).length, [notes])
  const echo = useMemo(
    () => (echoes && !query ? pickEcho(notes, shuffle) : null),
    [echoes, query, notes, shuffle],
  )

  // Search results are one flat list; otherwise notes are grouped by when they were last changed.
  const sections = useMemo(() => {
    if (query) return [{ title: '', data: matching }]
    const groups: { title: string; data: Note[] }[] = []
    for (const note of [...matching].sort((a, b) => b.updated - a.updated)) {
      const title = dateGroup(note.updated)
      const last = groups[groups.length - 1]
      if (last?.title === title) last.data.push(note)
      else groups.push({ title, data: [note] })
    }
    return groups
  }, [matching, query])

  const renderItem = useCallback(
    ({ item }: { item: Note }) => <NoteRow note={item} onOpen={onOpen} outOfRead={removedIds.has(item.id)} />,
    [onOpen, removedIds],
  )

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header
        title={<EnvMark />}
        sub={`${visibleCount} ${visibleCount === 1 ? 'fragment' : 'fragments'}`}
        right={header}
      />
      <SectionList
        sections={sections}
        keyExtractor={(note) => note.id}
        renderItem={renderItem}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140 }}
        initialNumToRender={12}
        windowSize={11}
        removeClippedSubviews
        ListHeaderComponent={
          <View>
            <View style={{ marginBottom: 16 }}>
              <SearchField value={query} onChange={setQuery} />
            </View>
            {echo && (
              <EchoCard note={echo} onOpen={() => onOpen(echo)} onShuffle={() => setShuffle((n) => n + 1)} />
            )}
          </View>
        }
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Eyebrow style={{ marginTop: 8, marginBottom: 8, marginLeft: 4 }}>{section.title}</Eyebrow>
          ) : null
        }
        ListEmptyComponent={
          notes.length === 0 ? (
            <Empty icon={<Icon.pen color={colors.accentLight} />} title="An empty vessel">
              Tap + to write your first fragment. Everything stays in plain markdown files.
            </Empty>
          ) : (
            <Empty icon={<Icon.search color={colors.accentLight} />} title="Nothing matches">
              Try fewer words, or a #tag.
            </Empty>
          )
        }
      />
    </View>
  )
}

function EchoCard({ note, onOpen, onShuffle }: { note: Note; onOpen: () => void; onShuffle: () => void }) {
  const { colors } = useTheme()
  return (
    <Animated.View entering={FadeIn.duration(320)}>
      <Press
        onPress={onOpen}
        scale={0.985}
        style={{
          backgroundColor: colors.inkSurface,
          borderRadius: 20,
          padding: 16,
          paddingRight: 48,
          marginBottom: 18,
        }}
      >
        <Eyebrow color={colors.accentLight} style={{ marginBottom: 8 }}>
          ✦ echo · {ago(note.created)}
        </Eyebrow>
        <Text
          numberOfLines={3}
          style={{ fontFamily: fonts.serifItalic, fontSize: 17, lineHeight: 27, color: colors.paperDim }}
        >
          “{excerpt(note.body, 220)}”
        </Text>
        <Press
          onPress={onShuffle}
          accessibilityLabel="Another echo"
          style={{ position: 'absolute', right: 6, top: 6, padding: 10 }}
        >
          <Icon.shuffle color={colors.paperDimmer} size={18} />
        </Press>
      </Press>
    </Animated.View>
  )
}
