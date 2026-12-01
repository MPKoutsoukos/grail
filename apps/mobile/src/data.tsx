// App state for the open home folder: notes, settings, saved views and the Read order. Stored in the
// same files, with the same rules, as the desktop app.

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  DEFAULT_THEME,
  currentTheme,
  EMPTY_READ_ORDER,
  SIDECARS,
  Home,
  isDeleted,
  markDeleted,
  moveInRead,
  orderedIds,
  parseReadOrders,
  placeInRead,
  takeOutOfRead,
  type Note,
  type ReadOrder,
  type ReadOrders,
  type Theme,
} from '@grail/core'
import { copyHome, deviceStore, loadFolder, saveFolder } from './store'
import type { HomeFolder } from './homeFolder'
import { useSidecar } from './useSidecar'
import type { ReadingFont } from './theme'

export type ReadLayout = 'manuscript' | 'timeline' | 'codex' | 'cards'
export interface Settings {
  theme: Theme
  readingFont: ReadingFont
  reviewTemplate: ReadLayout
  echoes: boolean
  haptics: boolean
  linkPreviews: boolean // true: fetch link previews automatically; false: ask each time
  [key: string]: unknown // settings only the desktop uses are kept as they are
}
const DEFAULT_SETTINGS: Settings = {
  theme: DEFAULT_THEME,
  readingFont: 'mono',
  reviewTemplate: 'manuscript',
  echoes: true,
  haptics: true,
  linkPreviews: false,
}

export interface SavedView {
  id: string
  name: string
  query: string
  created: number
}
function parseSettings(raw: unknown): Settings {
  const saved = (raw ?? {}) as Partial<Settings>
  // Saved settings hold a copy of the theme; the built-in themes may have changed since.
  return { ...DEFAULT_SETTINGS, ...saved, theme: currentTheme(saved.theme) }
}

function useData() {
  const [{ folder, firstRun }, setFolderState] = useState(loadFolder)
  const [home, setHome] = useState<Home | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [folderError, setFolderError] = useState<string | null>(null)

  // Load the notes from the folder, and again whenever the folder changes.
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFolderError(null)
    ;(async () => {
      try {
        const next = new Home(deviceStore(folder))
        const loaded = await next.loadNotes()
        if (!cancelled) {
          setHome(next)
          setNotes(loaded)
        }
      } catch (e) {
        // The folder was deleted, or Android no longer lets grail into it.
        if (!cancelled) {
          setHome(null)
          setNotes([])
          setFolderError(e instanceof Error ? e.message : String(e))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [folder])

  /** Switch to another folder, optionally bringing the current notes along (files it already has are kept). */
  const setFolder = useCallback(
    async (next: HomeFolder, bringNotes = false) => {
      if (bringNotes && home) {
        const target = deviceStore(next)
        await copyHome(home.store, target)
      }
      saveFolder(next)
      setFolderState((state) => ({ folder: next, firstRun: state.firstRun }))
    },
    [home],
  )
  const finishWelcome = useCallback(() => {
    saveFolder(folder)
    setFolderState((state) => ({ ...state, firstRun: false }))
  }, [folder])

  const [settings, setSettings, settingsReady] = useSidecar<Settings>(
    home,
    SIDECARS.settings,
    DEFAULT_SETTINGS,
    parseSettings,
  )
  const [views, setViews] = useSidecar<SavedView[]>(home, SIDECARS.views, [], (raw) =>
    Array.isArray(raw) ? raw : [],
  )
  const [readOrders, setReadOrders] = useSidecar<ReadOrders>(home, SIDECARS.review, {}, parseReadOrders)

  const saveNote = useCallback(
    async (note: Note) => {
      if (!home) return note
      const saved = await home.saveNote(note)
      setNotes((current) =>
        current.some((n) => n.id === saved.id)
          ? current.map((n) => (n.id === saved.id ? saved : n))
          : [saved, ...current],
      )
      return saved
    },
    [home],
  )

  const createNote = useCallback(
    async (type: Note['type']) => saveNote(home!.newNote(type)),
    [home, saveNote],
  )

  /** Delete = move to #deleted: the note stays in its file, hidden until a search asks for #deleted. */
  const deleteNote = useCallback(
    async (id: string) => {
      const note = notes.find((n) => n.id === id)
      if (note && !isDeleted(note)) await saveNote(markDeleted(note))
    },
    [notes, saveNote],
  )

  /** Delete for good (from #deleted): the file and its pictures go. */
  const purgeNote = useCallback(
    async (id: string) => {
      if (!home) return
      const note = notes.find((n) => n.id === id)
      if (note) await home.deleteNote(note)
      setNotes((current) => current.filter((n) => n.id !== id))
    },
    [home, notes],
  )

  /** One notebook's Read: its notes in order, and the actions that change the order. `key` '' is the main notebook. */
  const readView = useCallback(
    (key: string, eligible: Note[]) => {
      const state = readOrders[key] ?? EMPTY_READ_ORDER
      const byId = new Map(eligible.map((note) => [note.id, note]))
      const update = (change: (state: ReadOrder) => ReadOrder) =>
        setReadOrders((all) => ({ ...all, [key]: change(all[key] ?? EMPTY_READ_ORDER) }))
      return {
        notes: orderedIds(eligible, state).map((id) => byId.get(id)!),
        removedIds: new Set(state.removed),
        move: (id: string, direction: -1 | 1) =>
          update((current) => moveInRead(eligible, current, id, direction)),
        place: (id: string, index: number) => update((current) => placeInRead(eligible, current, id, index)),
        remove: (id: string) => update((current) => takeOutOfRead(current, id)),
      }
    },
    [readOrders, setReadOrders],
  )

  return useMemo(
    () => ({
      folder,
      firstRun,
      folderError,
      setFolder,
      finishWelcome,
      home,
      notes,
      loading: loading || (!folderError && !settingsReady),
      settings,
      updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) =>
        setSettings((current) => ({ ...current, [key]: value })),
      views,
      addView: (name: string, query: string) =>
        setViews((current) => [
          ...current,
          { id: String(Date.now()), name: name.trim() || 'Untitled view', query, created: Date.now() },
        ]),
      removeView: (id: string) => setViews((current) => current.filter((view) => view.id !== id)),
      readView,
      saveNote,
      createNote,
      deleteNote,
      purgeNote,
    }),
    [
      folder,
      firstRun,
      folderError,
      setFolder,
      finishWelcome,
      home,
      notes,
      loading,
      settingsReady,
      settings,
      setSettings,
      views,
      setViews,
      readView,
      saveNote,
      createNote,
      deleteNote,
      purgeNote,
    ],
  )
}

export type Data = ReturnType<typeof useData>

/** Loads the app state and passes it to `children`. */
export function DataProvider({ children }: { children: (data: Data) => ReactNode }) {
  return children(useData())
}
