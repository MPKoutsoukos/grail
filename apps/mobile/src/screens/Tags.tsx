import { useCallback, useMemo, useState } from 'react'
import { FlatList, Text, View } from 'react-native'
import { taggedNotes, collectTags, isQueryActive, matchesQuery, matchesText, type Note } from '@grail/core'
import { Empty, Header, Press, SearchField, styles } from '../ui'
import { useTheme } from '../theme'
import { NoteRow } from './NoteRow'

export function TagsScreen({
  notes,
  onOpen,
  onOpenTag,
  header,
}: {
  notes: Note[]
  onOpen: (note: Note) => void
  onOpenTag: (tag: string) => void
  header: React.ReactNode
}) {
  const { colors } = useTheme()
  const [query, setQuery] = useState('')
  const tags = useMemo(() => collectTags(notes), [notes])
  const maxCount = Math.max(1, ...tags.map((tag) => tag.count))
  const searching = isQueryActive(query)
  const results = useMemo(
    () => (searching ? notes.filter((note) => matchesQuery(note, query)) : []),
    [notes, query, searching],
  )
  const renderNote = useCallback(
    ({ item }: { item: Note }) => <NoteRow note={item} onOpen={onOpen} />,
    [onOpen],
  )

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header title="tags" sub={`${tags.length} in use`} right={header} />
      <View style={{ paddingHorizontal: 16, marginTop: 12, marginBottom: 8 }}>
        <SearchField value={query} onChange={setQuery} placeholder="#npcs #lore -#draft OR words" />
      </View>
      {searching ? (
        <FlatList
          data={results}
          keyExtractor={(note) => note.id}
          renderItem={renderNote}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140 }}
          ListEmptyComponent={<Empty title="No matches" />}
        />
      ) : (
        <FlatList
          data={tags}
          keyExtractor={(tag) => tag.name}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140 }}
          renderItem={({ item }) => (
            <TagRow
              name={item.name}
              count={item.count}
              share={item.count / maxCount}
              onPress={() => onOpenTag(item.name)}
            />
          )}
          ListEmptyComponent={
            <Empty title="No tags yet">Write #places anywhere in a note to start one.</Empty>
          }
        />
      )}
    </View>
  )
}

/** One tag: its name, how many notes it has, and a bar comparing that to the biggest tag. */
function TagRow({
  name,
  count,
  share,
  onPress,
}: {
  name: string
  count: number
  share: number
  onPress: () => void
}) {
  const { colors } = useTheme()
  const bar = '■'.repeat(Math.max(1, Math.round(share * 10)))
  return (
    <Press
      onPress={onPress}
      style={[
        styles.row,
        {
          paddingVertical: 10,
          gap: 12,
          borderBottomWidth: 1,
          borderStyle: 'dashed',
          borderColor: colors.inkSurface2,
        },
      ]}
    >
      <Text style={[styles.text, { flex: 1, color: colors.accentLight }]}>#{name}</Text>
      <Text style={[styles.small, { color: colors.accent }]}>{bar}</Text>
      <Text style={[styles.small, { color: colors.paperDimmer, minWidth: 24, textAlign: 'right' }]}>
        {count}
      </Text>
    </Press>
  )
}

export function TagScreen({
  tag,
  notes,
  onBack,
  onOpen,
  onRead,
}: {
  tag: string
  notes: Note[]
  onBack: () => void
  onOpen: (note: Note) => void
  onRead: () => void
}) {
  const { colors } = useTheme()
  const [query, setQuery] = useState('')
  const tagged = useMemo(() => taggedNotes(notes, tag), [notes, tag])
  const shown = useMemo(() => tagged.filter((note) => matchesText(note, query)), [tagged, query])
  const renderNote = useCallback(
    ({ item }: { item: Note }) => <NoteRow note={item} onOpen={onOpen} />,
    [onOpen],
  )
  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header
        title={`#${tag}`}
        sub={`${tagged.length} ${tagged.length === 1 ? 'note' : 'notes'}`}
        onBack={onBack}
        right={
          tagged.length ? (
            <Press onPress={onRead} hitSlop={6} style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
              <Text style={[styles.text, { color: colors.accentLight }]}>[read]</Text>
            </Press>
          ) : null
        }
      />
      <View style={{ paddingHorizontal: 16, marginTop: 12, marginBottom: 8 }}>
        <SearchField value={query} onChange={setQuery} placeholder={`search #${tag}`} />
      </View>
      <FlatList
        data={shown}
        keyExtractor={(note) => note.id}
        renderItem={renderNote}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 60 }}
        ListEmptyComponent={<Empty title={tagged.length ? 'Nothing matches' : 'Nothing tagged yet'} />}
      />
    </View>
  )
}
