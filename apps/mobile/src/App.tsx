import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Alert, BackHandler, Image, Modal, Pressable, Text, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import * as Haptics from 'expo-haptics'
import * as ImagePicker from 'expo-image-picker'
import { File } from 'expo-file-system'
import { useFonts } from 'expo-font'
// Import single weights: the package roots would bundle every weight.
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular'
import { Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader/400Regular_Italic'
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular'
import {
  categoryPool,
  collectCategories,
  extForMime,
  isDeleted,
  noteKind,
  type Home,
  type Note,
  type NoteType,
} from '@grail/core'
import { DataProvider, type Data } from './data'
import { PreviewsProvider } from './linkpreview'
import { ThemeProvider, alpha, palette, fonts, useTheme } from './theme'
import { Icon, NoteTypeIcon } from './icons'
import { IconButton, Press, Row, styles } from './ui'
import { screenIn, screenOut, sheetIn } from './motion'
import { saveSnapshot, type SnapshotKind } from './snapshot'
import { BrowseScreen } from './screens/Browse'
import { ReadScreen } from './screens/Read'
import { TagScreen, TagsScreen } from './screens/Tags'
import { EditorScreen } from './screens/Editor'
import { DrawScreen } from './screens/Draw'
import { AboutScreen, LicencesScreen, SettingsScreen } from './screens/Settings'
import { HomeScreen, WelcomeScreen } from './screens/Welcome'

type Tab = 'browse' | 'read' | 'tags'

type Route =
  | { name: 'editor'; id: string }
  | { name: 'settings' }
  | { name: 'home' }
  | { name: 'tour' }
  | { name: 'about' }
  | { name: 'licences' }
  | { name: 'tag'; tag: string }
  | { name: 'tagRead'; tag: string }

export default function App() {
  const [fontsLoaded] = useFonts({
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    JetBrainsMono_400Regular,
  })

  const screen = (data: Data) => {
    if (!fontsLoaded) return <Splash />
    if (data.firstRun) return <WelcomeScreen data={data} />
    if (data.folderError) return <HomeScreen data={data} />
    if (data.loading) return <Splash />
    return <Shell data={data} />
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <DataProvider>
          {(data) => (
            <ThemeProvider theme={data.settings.theme} reading={data.settings.readingFont}>
              <PreviewsProvider
                always={data.settings.linkPreviews === true}
                setAlways={(v) => data.updateSetting('linkPreviews', v)}
              >
                {screen(data)}
              </PreviewsProvider>
            </ThemeProvider>
          )}
        </DataProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

// Same image and size as the native splash screen (app.json), so the switch between them isn't visible.
// It's an image rather than text because the fonts are still loading at this point.
const SPLASH = require('../assets/splash.png')

function Splash() {
  const colors = palette()
  return (
    <View style={{ flex: 1, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={SPLASH} style={{ width: 200, height: 200 }} />
    </View>
  )
}

/** The main app: three tabs, with other screens stacked on top of them. */
function Shell({ data }: { data: Data }) {
  const { colors } = useTheme()
  const [tab, setTab] = useState<Tab>('browse')
  const [stack, setStack] = useState<Route[]>([])
  const [sheetOpen, setSheetOpen] = useState(false)
  const [readNotebook, setReadNotebook] = useState<string | null>(null)

  const top = stack[stack.length - 1]
  const push = useCallback((route: Route) => setStack((st) => [...st, route]), [])
  const pop = useCallback(() => setStack((st) => st.slice(0, -1)), [])
  const open = useCallback((note: Note) => push({ name: 'editor', id: note.id }), [push])

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.ink)
  }, [colors.ink])

  // Android back button: close the sheet, then the top screen, then go back to Browse.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sheetOpen) setSheetOpen(false)
      else if (stack.length) pop()
      else if (tab !== 'browse') setTab('browse')
      else return false
      return true
    })
    return () => sub.remove()
  }, [sheetOpen, stack.length, tab, pop])

  const createNote = async (type: NoteType) => {
    setSheetOpen(false)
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

  const timeline = data.notes.filter((n) => noteKind(n) === 'timeline' && !isDeleted(n))
  const mainRead = data.reviewView('', timeline)
  const read = readNotebook ? data.reviewView(readNotebook, categoryPool(data.notes, readNotebook)) : mainRead
  const allTags = collectCategories(data.notes)

  const settingsButton = (
    <IconButton onPress={() => push({ name: 'settings' })} label="Settings">
      <Icon.settings color={colors.paperDim} />
    </IconButton>
  )

  const overlay = top ? routeScreen(top, { data, push, pop, open, exportRead, allTags }) : null

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <StatusBar style={colors.light ? 'dark' : 'light'} />

      <View style={{ flex: 1 }}>
        {tab === 'browse' && (
          <BrowseScreen
            notes={data.notes}
            removedIds={mainRead.removedIds}
            echoes={data.settings.echoes}
            onOpen={open}
            header={settingsButton}
          />
        )}
        {tab === 'read' && (
          <ReadScreen
            notebook={readNotebook}
            onNotebook={setReadNotebook}
            tags={allTags}
            notes={read.compiled}
            template={data.settings.reviewTemplate}
            header={settingsButton}
            onEdit={(id) => push({ name: 'editor', id })}
            onMove={read.move}
            onRemove={read.remove}
            onDelete={(id) => void data.deleteNote(id)}
            onPlace={read.place}
            onExport={exportRead(readNotebook, read.compiled)}
          />
        )}
        {tab === 'tags' && (
          <TagsScreen
            notes={data.notes}
            onOpen={open}
            onOpenTag={(tag) => push({ name: 'tag', tag })}
            header={settingsButton}
          />
        )}
        {tab === 'browse' && <NewNoteButton onPress={() => setSheetOpen(true)} />}
      </View>

      <TabBar tab={tab} haptics={data.settings.haptics} onChange={setTab} />

      {overlay && (
        <Animated.View
          key={stack.length}
          entering={screenIn}
          exiting={screenOut}
          style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.ink }}
        >
          {overlay}
        </Animated.View>
      )}

      <NewNoteSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onPick={(t) => void createNote(t)}
      />
    </View>
  )
}

type RouteContext = {
  data: Data
  push: (route: Route) => void
  pop: () => void
  open: (note: Note) => void
  exportRead: (notebook: string | null, notes: Note[]) => (kind: SnapshotKind) => Promise<void>
  allTags: ReturnType<typeof collectCategories>
}

/** The screen for a stacked route, or null if its note no longer exists. */
function routeScreen(route: Route, { data, push, pop, open, exportRead, allTags }: RouteContext): ReactNode {
  switch (route.name) {
    case 'editor': {
      const note = data.notes.find((n) => n.id === route.id)
      if (!note) return null
      if (note.type === 'drawing') {
        const home = data.home!
        return (
          <DrawScreen
            key={note.id}
            note={note}
            readScene={(id) => home.readScene(id)}
            readImage={(name) => home.store.read(name)}
            onPersist={(n, png, scene) => saveDrawing(data, home, n, png, scene)}
            onDelete={(id) => {
              pop()
              void (isDeleted(note) ? data.purgeNote(id) : data.deleteNote(id))
            }}
            onClose={pop}
          />
        )
      }
      return (
        <EditorScreen
          key={note.id}
          note={note}
          onSave={data.saveNote}
          onDelete={() => confirmDelete(data, note, pop)}
          onClose={pop}
          onAttach={(n) => attachImage(data, n)}
        />
      )
    }
    case 'settings':
      return (
        <SettingsScreen
          data={data}
          onBack={pop}
          onOpenAbout={() => push({ name: 'about' })}
          onOpenHome={() => push({ name: 'home' })}
          onOpenTour={() => push({ name: 'tour' })}
        />
      )
    case 'home':
      return <HomeScreen data={data} onBack={pop} />
    case 'tour':
      return <WelcomeScreen data={data} tourOnly onDone={pop} />
    case 'about':
      return <AboutScreen onBack={pop} onOpenLicences={() => push({ name: 'licences' })} />
    case 'licences':
      return <LicencesScreen onBack={pop} />
    case 'tag':
      return (
        <TagScreen
          tag={route.tag}
          notes={data.notes}
          onBack={pop}
          onOpen={open}
          onRead={() => push({ name: 'tagRead', tag: route.tag })}
        />
      )
    case 'tagRead': {
      const read = data.reviewView(route.tag, categoryPool(data.notes, route.tag))
      return (
        <ReadScreen
          notebook={route.tag}
          tags={allTags}
          notes={read.compiled}
          template={data.settings.reviewTemplate}
          onBack={pop}
          onEdit={(id) => push({ name: 'editor', id })}
          onMove={read.move}
          onRemove={read.remove}
          onDelete={(id) => void data.deleteNote(id)}
          onPlace={read.place}
          onExport={exportRead(route.tag, read.compiled)}
        />
      )
    }
  }
}

/** Saves a drawing's vector scene and, if there is one, a new PNG preview. */
async function saveDrawing(data: Data, home: Home, note: Note, png: string | null, scene: string) {
  await home.writeScene(note.id, scene)
  const oldPreview = note.drawingPath
  let drawingPath = oldPreview
  // Each version gets a new file name. Android caches images by file name, so reusing the
  // name would keep showing the old drawing until the app restarts.
  if (png) {
    try {
      drawingPath = await home.saveImage(`${note.id}-${Date.now().toString(36)}.png`, png)
    } catch {
      // Keep the old preview.
    }
  }
  await data.saveNote({ ...note, ...(drawingPath ? { drawingPath } : {}) })
  // Remove the old preview only after the note points at the new one.
  if (oldPreview && oldPreview !== drawingPath && !oldPreview.startsWith('data:')) {
    await home.store.remove(oldPreview).catch(() => {})
  }
}

async function attachImage(data: Data, note: Note) {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 })
  const asset = result.canceled ? undefined : result.assets[0]
  if (!asset) return
  const name = `${note.id}-media.${extForMime(asset.mimeType ?? 'image/jpeg')}`
  await data.home!.store.write(name, await new File(asset.uri).bytes())
  await data.saveNote({ ...note, mediaPath: name })
}

/** The first delete moves a note to #deleted; deleting it from there removes the file. */
function confirmDelete(data: Data, note: Note, close: () => void) {
  if (isDeleted(note)) {
    Alert.alert(
      'Delete this note for good?',
      'It’s already in #deleted. Its file and pictures go, and it can’t be brought back.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete for good',
          style: 'destructive',
          onPress: () => {
            close()
            void data.purgeNote(note.id)
          },
        },
      ],
    )
  } else {
    Alert.alert(
      'Delete this note?',
      'It moves to #deleted: hidden everywhere, but search #deleted to find it again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            close()
            void data.deleteNote(note.id)
          },
        },
      ],
    )
  }
}

const TABS = [
  { key: 'browse', label: 'Browse', Icon: Icon.library },
  { key: 'read', label: 'Read', Icon: Icon.read },
  { key: 'tags', label: 'Tags', Icon: Icon.hash },
] as const

function TabBar({ tab, haptics, onChange }: { tab: Tab; haptics: boolean; onChange: (tab: Tab) => void }) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={[
        styles.row,
        {
          borderTopWidth: 1,
          borderTopColor: alpha(colors.inkSurface2, 0.7),
          backgroundColor: colors.ink,
          paddingBottom: insets.bottom,
          paddingTop: 6,
        },
      ]}
    >
      {TABS.map(({ key, label, Icon: TabIcon }) => {
        const active = tab === key
        const color = active ? colors.accentLight : colors.paperDimmer
        return (
          <Pressable
            key={key}
            onPress={() => {
              if (haptics && !active) void Haptics.selectionAsync()
              onChange(key)
            }}
            style={{ flex: 1, alignItems: 'center', paddingBottom: 6 }}
          >
            <View
              style={{
                width: 60,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? alpha(colors.accent, 0.16) : 'transparent',
              }}
            >
              <TabIcon color={color} size={22} />
            </View>
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11.5, marginTop: 3, color }}>{label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

function NewNoteButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={onPress}
      haptic
      scale={0.95}
      accessibilityLabel="Create"
      style={{
        position: 'absolute',
        right: 20,
        bottom: 20,
        width: 64,
        height: 64,
        borderRadius: 22,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: colors.accent,
        shadowOpacity: 0.5,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      }}
    >
      <Icon.plus color={colors.onAccent} size={28} strokeWidth={2} />
    </Press>
  )
}

const NOTE_TYPES = [
  { type: 'text', label: 'Fragment', hint: 'Write — titled with the date and time' },
  { type: 'drawing', label: 'Drawing', hint: 'Sketch a map, a diagram, a face' },
  { type: 'media', label: 'Image', hint: 'Keep a reference picture' },
] as const

function NewNoteSheet({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean
  onClose: () => void
  onPick: (type: NoteType) => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} style={{ flex: 1 }}>
        <Pressable
          onPress={onClose}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}
        >
          <Animated.View
            entering={sheetIn}
            style={{
              backgroundColor: colors.inkSurface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingTop: 10,
              paddingBottom: insets.bottom + 12,
            }}
          >
            <View
              style={{
                alignSelf: 'center',
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.inkSurface2,
                marginBottom: 8,
              }}
            />
            {NOTE_TYPES.map(({ type, label, hint }) => (
              <Row
                key={type}
                icon={<NoteTypeIcon type={type} color={colors.accentLight} size={22} />}
                title={label}
                hint={hint}
                onPress={() => onPick(type)}
              />
            ))}
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Modal>
  )
}
