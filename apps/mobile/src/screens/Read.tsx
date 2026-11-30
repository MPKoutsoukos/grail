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
import { Empty, Header, IconButton, Row, Sheet } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Icon } from '../icons'
import { Markdown } from '../markdown'
import { ImageViewer, RevealImage, prefetchAspects, type Opened } from '../images'
import { SwipeRow } from '../swipe'
import { EASE_OUT, sheetIn } from '../motion'
import type { ReviewTemplate } from '../data'
import { NotebookSearch } from './NotebookSearch'

const dayKey = (time: number) => new Date(time).toDateString()
const dayLabel = (time: number) => {
  const date = new Date(time)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}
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
  template: ReviewTemplate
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
    const newDay = !prev || dayKey(prev.created) !== dayKey(item.created)
    const image = item.drawingPath ?? item.mediaPath
    const asCard = template === 'cards'
    return (
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(180)}>
        {detached && <PlaceGap onPress={() => placeAt(index)} />}
        {newDay && (
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 11,
              letterSpacing: 1.2,
              textTransform: 'uppercase',
              color: alpha(colors.accentLight, 0.85),
              marginTop: index === 0 ? 4 : 18,
              marginBottom: 8,
              marginLeft: -10,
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
                ? { backgroundColor: colors.inkSurface, borderRadius: 20, padding: 18 }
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
        <View style={{ height: asCard ? 14 : 22 }} />
      </Animated.View>
    )
  }

  const notebookName = notebook ? `#${notebook}` : null

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header
        title={notebookName ?? 'Read'}
        sub={`${notes.length} ${notes.length === 1 ? 'fragment' : 'fragments'}${notebook ? ' · tag notebook' : ''}`}
        onBack={onBack}
        right={
          <>
            {notes.length > 0 && (
              <IconButton onPress={() => setSnapshotOpen(true)} label="Save a snapshot">
                <Icon.download color={colors.paperDim} />
              </IconButton>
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
          paddingLeft: 30,
          paddingRight: 20,
          paddingTop: 6,
          paddingBottom: detached ? 200 : 140,
        }}
        initialNumToRender={6}
        windowSize={9}
        ListFooterComponent={detached ? <PlaceGap onPress={() => placeAt(shown.length)} /> : undefined}
        ListEmptyComponent={
          <Empty
            icon={<Icon.read color={colors.accentLight} />}
            title={notebookName ? `Nothing in ${notebookName} yet` : 'Nothing to read yet'}
          >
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
          icon={<Icon.pen color={colors.accentLight} />}
          title="Save as a note (.md)"
          hint="All of these fragments in one markdown note, kept in your notes."
          onPress={() => {
            setSnapshotOpen(false)
            onExport('md')
          }}
        />
        <Row
          icon={<Icon.download color={colors.accentLight} />}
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
          height: 40,
          borderRadius: 12,
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: alpha(colors.accentLight, pressed ? 0.9 : 0.5),
          backgroundColor: alpha(colors.accent, pressed ? 0.18 : 0.08),
          alignItems: 'center',
          justifyContent: 'center',
        })}
      >
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 12.5, color: colors.accentLight }}>
          place here
        </Text>
      </Pressable>
    </Animated.View>
  )
}

/** Floating bar at the bottom showing the detached fragment, with a button to cancel the move. */
function DetachedBar({ note, onCancel }: { note: Note; onCancel: () => void }) {
  const { colors } = useTheme()
  return (
    <Animated.View
      entering={sheetIn}
      exiting={FadeOut.duration(150)}
      style={{
        position: 'absolute',
        left: 14,
        right: 14,
        bottom: 16,
        backgroundColor: colors.inkSurface2,
        borderRadius: 18,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        elevation: 10,
        shadowColor: '#000',
        shadowOpacity: 0.35,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      }}
    >
      <Icon.chapters color={colors.accentLight} size={20} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.serif, fontSize: 16, color: colors.paper }}>
          {excerpt(note.body, 60) || note.title}
        </Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.paperDimmer }}>
          Tap a “place here” gap to put it there
        </Text>
      </View>
      <IconButton onPress={onCancel} label="Put it back where it was">
        <Icon.close color={colors.paperDim} size={18} />
      </IconButton>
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
  const { colors } = useTheme()
  // Close the menu first, then act on the note it was opened for.
  const act = (action: (note: Note) => void) => () => {
    if (!note) return
    onClose()
    action(note)
  }
  return (
    <Sheet visible={!!note} onClose={onClose}>
      <Row icon={<Icon.pen color={colors.accentLight} />} title="Edit" onPress={act((n) => onEdit(n.id))} />
      {index > 0 && (
        <Row
          icon={<Icon.chevronUp color={colors.accentLight} />}
          title="Move up"
          onPress={act((n) => onMove(n.id, -1))}
        />
      )}
      {index >= 0 && index < count - 1 && (
        <Row
          icon={<Icon.chevronDown color={colors.accentLight} />}
          title="Move down"
          onPress={act((n) => onMove(n.id, 1))}
        />
      )}
      <Row
        icon={<Icon.chapters color={colors.accentLight} />}
        title="Move somewhere else"
        hint="Same as swiping right"
        onPress={act(onDetach)}
      />
      <Row
        icon={<Icon.close color="#f87171" />}
        title="Take out of this notebook"
        hint="It stays in Browse."
        onPress={act((n) => onRemove(n.id))}
      />
    </Sheet>
  )
}
