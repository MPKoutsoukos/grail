// The main app: three tabs (Browse, Read, Tags), with other screens stacked on top (see routes.tsx).

import { useCallback, useEffect, useState } from 'react'
import { Alert, BackHandler, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import * as Haptics from 'expo-haptics'
import { collectTags, isDeleted, noteKind, taggedNotes, type Note, type NoteType } from '@grail/core'
import type { Data } from './data'
import { useTheme } from './theme'
import { Press, styles } from './ui'
import { screenIn, screenOut } from './motion'
import { saveSnapshot, type SnapshotKind } from './snapshot'
import { BrowseScreen } from './screens/Browse'
import { ReadScreen } from './screens/Read'
import { TagsScreen } from './screens/Tags'
import { TabBar, type Tab } from './TabBar'
import { NewNoteSheet } from './NewNote'
import { renderRoute, type Route } from './routes'

export function Shell({ data }: { data: Data }) {
  const { colors } = useTheme()
  const [tab, setTab] = useState<Tab>('browse')
  const [stack, setStack] = useState<Route[]>([])
  const [newNoteOpen, setNewNoteOpen] = useState(false)
  const [readNotebook, setReadNotebook] = useState<string | null>(null)

  const push = useCallback((route: Route) => setStack((routes) => [...routes, route]), [])
  const pop = useCallback(() => setStack((routes) => routes.slice(0, -1)), [])
  const openNote = useCallback((note: Note) => push({ name: 'editor', id: note.id }), [push])

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.ink)
  }, [colors.ink])

  // Android back button: close the sheet, then the top screen, then go back to Browse.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (newNoteOpen) setNewNoteOpen(false)
      else if (stack.length) pop()
      else if (tab !== 'browse') setTab('browse')
      else return false
      return true
    })
    return () => subscription.remove()
  }, [newNoteOpen, stack.length, tab, pop])

  const createNote = async (type: NoteType) => {
    setNewNoteOpen(false)
    if (data.settings.haptics) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    const note = await data.createNote(type)
    push({ name: 'editor', id: note.id })
  }

  const exportRead = useCallback(
    (notebook: string | null, notes: Note[]) => async (kind: SnapshotKind) => {
      if (!data.home || notes.length === 0) return
      try {
        const { id, title } = await saveSnapshot(data, notebook, notes, kind)
        const what = kind === 'md' ? 'A markdown copy' : 'A PDF copy'
        Alert.alert('Snapshot saved', `${what} is in your notes as “${title}”.`, [
          { text: 'OK', style: 'cancel' },
          { text: 'Open', onPress: () => push({ name: 'editor', id }) },
        ])
      } catch (e) {
        Alert.alert('Couldn’t save the snapshot', e instanceof Error ? e.message : String(e))
      }
    },
    [data, push],
  )

  const dated = data.notes.filter((note) => noteKind(note) === 'dated' && !isDeleted(note))
  const mainRead = data.readView('', dated)
  const read = readNotebook ? data.readView(readNotebook, taggedNotes(data.notes, readNotebook)) : mainRead
  const tags = collectTags(data.notes)
  const top = stack[stack.length - 1]
  const topScreen = top ? renderRoute(top, { data, navigation: { push, pop }, tags, exportRead }) : null

  const settingsButton = (
    <Press
      onPress={() => push({ name: 'settings' })}
      accessibilityLabel="Settings"
      hitSlop={6}
      style={{ padding: 8 }}
    >
      <Text style={[styles.text, { color: colors.paperDim }]}>[settings]</Text>
    </Press>
  )

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <StatusBar style={colors.light ? 'dark' : 'light'} />

      <View style={{ flex: 1 }}>
        {tab === 'browse' && (
          <BrowseScreen
            notes={data.notes}
            removedIds={mainRead.removedIds}
            echoes={data.settings.echoes}
            onOpen={openNote}
            header={settingsButton}
          />
        )}
        {tab === 'read' && (
          <ReadScreen
            notebook={readNotebook}
            onNotebook={setReadNotebook}
            tags={tags}
            notes={read.notes}
            template={data.settings.reviewTemplate}
            header={settingsButton}
            onEdit={(id) => push({ name: 'editor', id })}
            onMove={read.move}
            onRemove={read.remove}
            onDelete={(id) => void data.deleteNote(id)}
            onPlace={read.place}
            onExport={exportRead(readNotebook, read.notes)}
          />
        )}
        {tab === 'tags' && (
          <TagsScreen
            notes={data.notes}
            onOpen={openNote}
            onOpenTag={(tag) => push({ name: 'tag', tag })}
            header={settingsButton}
          />
        )}
      </View>

      <TabBar
        tab={tab}
        haptics={data.settings.haptics}
        onChange={setTab}
        onNew={() => setNewNoteOpen(true)}
      />

      {topScreen && (
        <Animated.View
          key={stack.length}
          entering={screenIn}
          exiting={screenOut}
          style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.ink }}
        >
          {topScreen}
        </Animated.View>
      )}

      <NewNoteSheet
        visible={newNoteOpen}
        onClose={() => setNewNoteOpen(false)}
        onPick={(type) => void createNote(type)}
      />
    </View>
  )
}
