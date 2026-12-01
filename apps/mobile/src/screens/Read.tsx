// Read screen: the notes of one notebook in order, with the date shown when the day changes.
// The main notebook is notes with a date-and-time title; a #tag shows that tag's notebook instead.
//
//   swipe left   delete (asks first)
//   swipe right  detach, then tap a "place here" gap to move it
//   long-press   menu: edit, move, take out of the notebook

import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'
import { excerpt, type Note } from '@grail/core'
import { Empty, Header, Press, Row, Sheet, styles } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Markdown } from '../markdown'
import { ImageViewer, RevealImage, prefetchAspects, type Opened } from '../images'
import { SwipeRow } from '../swipe'
import { EASE_OUT, sheetIn } from '../motion'
import type { ReadLayout } from '../data'
import { NotebookSearch } from './NotebookSearch'
import { dayLabel, sameDay } from '../dates'

const listMotion = LinearTransition.duration(200).easing(EASE_OUT)

export function ReadScreen({
  notebook,
  onNotebook,
  tags,
  notes,
  template,
  header,
  onBack,
  onEdit,
  onMove,
  onRemove,
  onDelete,
  onPlace,
  onExport,
}: {
  notebook: string | null
  onNotebook?: (tag: string | null) => void
  tags: { name: string; count: number }[]
  notes: Note[]
  template: ReadLayout
  header?: React.ReactNode
  onBack?: () => void
  onEdit: (id: string) => void
  onMove: (id: string, dir: -1 | 1) => void
  onRemove: (id: string) => void
  onDelete: (id: string) => void
  onPlace: (id: string, index: number) => void
  onExport: (kind: 'md' | 'pdf') => void
}) {
  const { colors } = useTheme()
  const [menuNote, setMenuNote] = useState<Note | null>(null)
  const [snapshotOpen, setSnapshotOpen] = useState(false)
  const [detached, setDetached] = useState<Note | null>(null)
  const [openedImage, setOpenedImage] = useState<Opened | null>(null)
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set())

  // While a note is detached it's left out of the list, so the gaps show where it can go.
  const shown = useMemo(
    () => (detached ? notes.filter((note) => note.id !== detached.id) : notes),
    [notes, detached],
  )
  useEffect(() => {
    prefetchAspects(notes.map((note) => note.drawingPath ?? note.mediaPath).filter((p): p is string => !!p))
  }, [notes])

  // Images fade in the first time they scroll into view.
  const onViewable = useRef(({ viewableItems }: { viewableItems: { item: Note }[] }) => {
    setRevealed((prev) => {
      const fresh = viewableItems.filter((v) => v.item && !prev.has(v.item.id))
      if (!fresh.length) return prev
      const next = new Set(prev)
      for (const v of fresh) next.add(v.item.id)
      return next
    })
  }).current

  const askDelete = (note: Note) => {
    Alert.alert(
      'Delete this fragment?',
      `${excerpt(note.body, 80) || note.title}\n\nIt moves to #deleted: hidden everywhere, but search #deleted to find it again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(note.id) },
      ],
    )
  }
  const detach = (note: Note) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setDetached(note)
  }
  const placeAt = (index: number) => {
    if (!detached) return
    void Haptics.selectionAsync()
    onPlace(detached.id, index)
    setDetached(null)
  }

  const renderItem = ({ item, index }: { item: Note; index: number }) => {
    const prev = shown[index - 1]
    const newDay = !prev || !sameDay(prev.created, item.created)
    const image = item.drawingPath ?? item.mediaPath
    const asCard = template === 'cards'
    return (
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(180)}>
        {detached && <PlaceGap onPress={() => placeAt(index)} />}
        {newDay && (
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 12,
              color: colors.accentLight,
              marginTop: index === 0 ? 4 : 16,
              marginBottom: 6,
            }}
          >
            {dayLabel(item.created)}
          </Text>
        )}
        <SwipeRow onLeft={() => askDelete(item)} onRight={() => detach(item)}>
          <Pressable
            onLongPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              setMenuNote(item)
            }}
            delayLongPress={380}
            style={({ pressed }) => [
              asCard
                ? { borderWidth: 1, borderColor: colors.inkSurface2, padding: 14 }
                : { paddingVertical: 2 },
              pressed ? { opacity: 0.88 } : null,
            ]}
          >
            {image ? (
              <RevealImage name={image} visible={revealed.has(item.id)} onOpen={setOpenedImage} />
            ) : null}
            {item.body ? <Markdown text={item.body} /> : null}
          </Pressable>
        </SwipeRow>
        <View style={{ height: asCard ? 12 : 18 }} />
      </Animated.View>
    )
  }

  const notebookName = notebook ? `#${notebook}` : null

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header
        title={notebookName ?? 'read'}
        sub={`${notes.length} ${notes.length === 1 ? 'fragment' : 'fragments'}${notebook ? ' · tag notebook' : ''}`}
        onBack={onBack}
        right={
          <>
            {notes.length > 0 && (
              <Press
                onPress={() => setSnapshotOpen(true)}
                accessibilityLabel="Save a snapshot"
                hitSlop={6}
                style={{ padding: 8 }}
              >
                <Text style={[styles.text, { color: colors.paperDim }]}>[snapshot]</Text>
              </Press>
            )}
            {header}
          </>
        }
      />

      {onNotebook && <NotebookSearch notebook={notebook} tags={tags} onChange={onNotebook} />}

      <Animated.FlatList
        data={shown}
        keyExtractor={(note) => note.id}
        renderItem={renderItem}
        itemLayoutAnimation={listMotion}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 8 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 6,
          paddingBottom: detached ? 200 : 140,
        }}
        initialNumToRender={6}
        windowSize={9}
        ListFooterComponent={detached ? <PlaceGap onPress={() => placeAt(shown.length)} /> : undefined}
        ListEmptyComponent={
          <Empty title={notebookName ? `Nothing in ${notebookName} yet` : 'Nothing to read yet'}>
            {notebook
              ? 'Fragments with this tag show up here.'
              : 'Fragments that keep their date-and-time title show up here.'}
          </Empty>
        }
      />

      {detached && <DetachedBar note={detached} onCancel={() => setDetached(null)} />}

      <ImageViewer opened={openedImage} onClose={() => setOpenedImage(null)} />

      <FragmentMenu
        note={menuNote}
        index={menuNote ? notes.findIndex((note) => note.id === menuNote.id) : -1}
        count={notes.length}
        onClose={() => setMenuNote(null)}
        onEdit={onEdit}
        onMove={onMove}
        onDetach={detach}
        onRemove={onRemove}
      />

      <Sheet
        visible={snapshotOpen}
        onClose={() => setSnapshotOpen(false)}
        title={`Snapshot of ${notebookName ?? 'your notebook'}`}
      >
        <Row
          title="Save as a note (.md)"
          hint="All of these fragments in one markdown note, kept in your notes."
          onPress={() => {
            setSnapshotOpen(false)
            onExport('md')
          }}
        />
        <Row
          title="Save as PDF"
          hint="A typeset copy kept in your notes; opens in your PDF viewer."
          onPress={() => {
            setSnapshotOpen(false)
            onExport('pdf')
          }}
        />
      </Sheet>
    </View>
  )
}

/** Drop target shown between fragments while one is detached. */
function PlaceGap({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({
          marginVertical: 6,
          paddingVertical: 8,
          paddingHorizontal: 10,
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: colors.accent,
          backgroundColor: pressed ? alpha(colors.accent, 0.15) : 'transparent',
        })}
      >
        <Text style={{ fontFamily: fonts.mono, fontSize: 13, color: colors.accent }}>&gt; place here</Text>
      </Pressable>
    </Animated.View>
  )
}

/** Bar at the bottom while a fragment is being moved, with a way to cancel. */
function DetachedBar({ note, onCancel }: { note: Note; onCancel: () => void }) {
  const { colors } = useTheme()
  return (
    <Animated.View
      entering={sheetIn}
      exiting={FadeOut.duration(150)}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.inkSurface,
        borderTopWidth: 1,
        borderTopColor: colors.accent,
        paddingHorizontal: 16,
        paddingVertical: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.mono, fontSize: 14, color: colors.paper }}>
          <Text style={{ color: colors.accent }}>moving: </Text>
          {excerpt(note.body, 60) || note.title}
        </Text>
        <Text style={{ fontFamily: fonts.mono, fontSize: 12, color: colors.paperDimmer }}>
          tap a “place here” gap to put it there
        </Text>
      </View>
      <Press onPress={onCancel} accessibilityLabel="Put it back where it was" hitSlop={8}>
        <Text style={{ fontFamily: fonts.mono, fontSize: 13, color: colors.paperDim }}>[cancel]</Text>
      </Press>
    </Animated.View>
  )
}

/** Long-press menu for one fragment. */
function FragmentMenu({
  note,
  index,
  count,
  onClose,
  onEdit,
  onMove,
  onDetach,
  onRemove,
}: {
  note: Note | null
  index: number
  count: number
  onClose: () => void
  onEdit: (id: string) => void
  onMove: (id: string, dir: -1 | 1) => void
  onDetach: (note: Note) => void
  onRemove: (id: string) => void
}) {
  // Close the menu first, then act on the note it was opened for.
  const act = (action: (note: Note) => void) => () => {
    if (!note) return
    onClose()
    action(note)
  }
  return (
    <Sheet visible={!!note} onClose={onClose}>
      <Row title="Edit" onPress={act((n) => onEdit(n.id))} />
      {index > 0 && <Row title="Move up" onPress={act((n) => onMove(n.id, -1))} />}
      {index >= 0 && index < count - 1 && <Row title="Move down" onPress={act((n) => onMove(n.id, 1))} />}
      <Row title="Move somewhere else" hint="Same as swiping right" onPress={act(onDetach)} />
      <Row
        title="Take out of this notebook"
        hint="It stays in Browse."
        onPress={act((n) => onRemove(n.id))}
      />
    </Sheet>
  )
}
