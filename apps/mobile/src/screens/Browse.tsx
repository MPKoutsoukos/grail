import { useCallback, useMemo, useState } from 'react'
import { SectionList, Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { excerpt, isDeleted, matchesText, pickEcho, type Note } from '@grail/core'
import { Empty, Header, Heading, Press, SearchField } from '../ui'
import { fonts, useTheme } from '../theme'
import { EnvMark } from '../env'
import { NoteRow } from './NoteRow'
import { ago, dateGroup } from '../dates'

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
            <View style={{ marginTop: 12, marginBottom: 8 }}>
              <SearchField value={query} onChange={setQuery} />
            </View>
            {echo && (
              <EchoCard note={echo} onOpen={() => onOpen(echo)} onShuffle={() => setShuffle((n) => n + 1)} />
            )}
          </View>
        }
        renderSectionHeader={({ section }) =>
          section.title ? <Heading style={{ marginTop: 18, marginBottom: 2 }}>{section.title}</Heading> : null
        }
        ListEmptyComponent={
          notes.length === 0 ? (
            <Empty title="An empty vessel">
              Tap + new to write your first fragment. Everything stays in plain markdown files.
            </Empty>
          ) : (
            <Empty title="Nothing matches">Try fewer words, or a #tag.</Empty>
          )
        }
      />
    </View>
  )
}

/** An older note brought back, on a green rule like a quote. */
function EchoCard({ note, onOpen, onShuffle }: { note: Note; onOpen: () => void; onShuffle: () => void }) {
  const { colors } = useTheme()
  const label = { fontFamily: fonts.mono, fontSize: 12, lineHeight: 17 }
  return (
    <Animated.View entering={FadeIn.duration(320)} style={{ marginTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
        <Text style={[label, { color: colors.accentLight }]}>echo · {ago(note.created)}</Text>
        <Press
          onPress={onShuffle}
          accessibilityLabel="Another echo"
          hitSlop={8}
          style={{ marginLeft: 'auto' }}
        >
          <Text style={[label, { color: colors.paperDimmer }]}>[another]</Text>
        </Press>
      </View>
      <Press onPress={onOpen} style={{ borderLeftWidth: 2, borderLeftColor: colors.accent, paddingLeft: 12 }}>
        <Text
          numberOfLines={3}
          style={{ fontFamily: fonts.mono, fontSize: 14, lineHeight: 21, color: colors.paperDim }}
        >
          {excerpt(note.body, 220)}
        </Text>
      </Press>
    </Animated.View>
  )
}
