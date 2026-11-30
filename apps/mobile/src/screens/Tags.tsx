import { useCallback, useMemo, useState } from 'react'
import { FlatList, Text, View } from 'react-native'
import {
  categoryPool,
  collectCategories,
  isQueryActive,
  matchesQuery,
  matchesText,
  type Note,
} from '@grail/core'
import { Empty, Header, Press, SearchField, styles } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Icon } from '../icons'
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
  const tags = useMemo(() => collectCategories(notes), [notes])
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
      <Header title="Tags" sub={`${tags.length} in use`} right={header} />
      <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
        <SearchField value={query} onChange={setQuery} placeholder="#npcs #lore -#draft  OR  words" mono />
      </View>
      {searching ? (
        <FlatList
          data={results}
          keyExtractor={(note) => note.id}
          renderItem={renderNote}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140 }}
          ListEmptyComponent={<Empty icon={<Icon.search color={colors.accentLight} />} title="No matches" />}
        />
      ) : (
        <FlatList
          data={tags}
          keyExtractor={(tag) => tag.name}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140, gap: 8 }}
          renderItem={({ item }) => (
            <TagRow
              name={item.name}
              count={item.count}
              share={item.count / maxCount}
              onPress={() => onOpenTag(item.name)}
            />
          )}
          ListEmptyComponent={
            <Empty icon={<Icon.hash color={colors.accentLight} />} title="No tags yet">
              Write #places anywhere in a note to start one.
            </Empty>
          }
        />
      )}
    </View>
  )
}

/** One tag, with a bar behind it showing how many notes it has compared to the biggest tag. */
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
  return (
    <Press
      onPress={onPress}
      scale={0.985}
      style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: colors.inkSurface }}
    >
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${share * 100}%`,
          backgroundColor: alpha(colors.accent, 0.12),
        }}
      />
      <View style={[styles.row, { paddingHorizontal: 16, paddingVertical: 15, gap: 12 }]}>
        <Icon.hash color={colors.accentLight} size={18} />
        <Text style={{ flex: 1, fontFamily: fonts.sans, fontSize: 16, color: colors.paper }}>{name}</Text>
        <Text style={{ fontFamily: fonts.mono, fontSize: 12, color: colors.paperDimmer }}>{count}</Text>
      </View>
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
  const tagged = useMemo(() => categoryPool(notes, tag), [notes, tag])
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
            <Press
              onPress={onRead}
              style={[
                styles.row,
                {
                  gap: 6,
                  backgroundColor: colors.inkSurface,
                  borderRadius: 999,
                  paddingHorizontal: 14,
                  height: 38,
                  marginRight: 6,
                },
              ]}
            >
              <Icon.read color={colors.accentLight} size={18} />
              <Text style={{ fontFamily: fonts.sansMedium, color: colors.accentLight }}>Read</Text>
            </Press>
          ) : null
        }
      />
      <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
        <SearchField value={query} onChange={setQuery} placeholder={`Search #${tag}`} />
      </View>
      <FlatList
        data={shown}
        keyExtractor={(note) => note.id}
        renderItem={renderNote}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 60 }}
        ListEmptyComponent={
          <Empty
            icon={<Icon.hash color={colors.accentLight} />}
            title={tagged.length ? 'Nothing matches' : 'Nothing tagged yet'}
          />
        }
      />
    </View>
  )
}
