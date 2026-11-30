// App state for the open home folder: notes, settings, saved views and the Read order. Stored in the
// same files, with the same rules, as the desktop app.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DEFAULT_THEME, SIDECARS, Home, isDeleted, markDeleted, type Note, type Theme } from '@grail/core'
import { copyHome, deviceStore, loadFolder, saveFolder, type HomeFolder } from './store'
import type { ReadingFont } from './theme'

export type ReviewTemplate = 'manuscript' | 'timeline' | 'codex' | 'cards'
export interface Settings {
  theme: Theme
  readingFont: ReadingFont
  reviewTemplate: ReviewTemplate
  echoes: boolean
  haptics: boolean
  linkPreviews: boolean // true: fetch link previews automatically; false: ask each time
  [key: string]: unknown // settings only the desktop uses are kept as they are
}
const DEFAULT_SETTINGS: Settings = {
  theme: DEFAULT_THEME,
  readingFont: 'serif',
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
interface ReviewState {
  order: string[]
  removed: string[]
}
type ReviewMap = Record<string, ReviewState>

/** A JSON sidecar file as state. It is only written back after an update, not after loading. */
function useSidecar<T>(home: Home | null, name: string, fallback: T, normalize: (raw: unknown) => T) {
  const [value, setValue] = useState<T>(fallback)
  const [ready, setReady] = useState(false)
  const dirty = useRef(false)
  const normalizeRef = useRef(normalize)
  useEffect(() => {
    normalizeRef.current = normalize
  })
  useEffect(() => {
    if (!home) return
    let cancelled = false
    home.readJson<unknown>(name, null).then((raw) => {
      if (cancelled) return
      setValue(normalizeRef.current(raw))
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [home, name])
  useEffect(() => {
    if (!home || !dirty.current) return
    dirty.current = false
    void home.writeJson(name, value)
  }, [home, name, value])
  const update = useCallback((change: (current: T) => T) => {
    dirty.current = true
    setValue(change)
  }, [])
  return [value, update, ready] as const
}

/**
 * The Read order: ids in the saved order first, then any notes that aren't in it yet, oldest first.
 * Removed notes and ids of notes that no longer exist are left out.
 */
function orderedIds(eligible: Note[], state: ReviewState): string[] {
  const exists = new Set(eligible.map((note) => note.id))
  const removed = new Set(state.removed)
  const ids = [...new Set(state.order)].filter((id) => exists.has(id) && !removed.has(id))
  const ordered = new Set(ids)
  const unordered = eligible
    .filter((note) => !ordered.has(note.id) && !removed.has(note.id))
    .sort((a, b) => a.created - b.created)
  return [...ids, ...unordered.map((note) => note.id)]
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
    (raw) => ({ ...DEFAULT_SETTINGS, ...(raw as Partial<Settings> | null) }),
  )
  const [views, setViews] = useSidecar<SavedView[]>(home, SIDECARS.views, [], (raw) =>
    Array.isArray(raw) ? raw : [],
  )
  const [review, setReview] = useSidecar<ReviewMap>(home, SIDECARS.review, {}, (raw) => {
    // Older files held one order for the main notebook; now there is one per notebook ('' = main).
    const old = raw as { order?: string[]; removed?: string[] } | null
    if (old && (Array.isArray(old.order) || Array.isArray(old.removed))) {
      return { '': { order: old.order ?? [], removed: old.removed ?? [] } }
    }
    return raw && typeof raw === 'object' ? (raw as ReviewMap) : {}
  })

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
  const reviewView = useCallback(
    (key: string, eligible: Note[]) => {
      const EMPTY: ReviewState = { order: [], removed: [] }
      const state = review[key] ?? EMPTY
      const byId = new Map(eligible.map((note) => [note.id, note]))
      const update = (change: (state: ReviewState) => ReviewState) =>
        setReview((all) => ({ ...all, [key]: change(all[key] ?? EMPTY) }))
      return {
        compiled: orderedIds(eligible, state).map((id) => byId.get(id)!),
        removedIds: new Set(state.removed),
        /** Swap a note with its neighbour above (-1) or below (1). */
        move: (id: string, direction: -1 | 1) =>
          update((current) => {
            const ids = orderedIds(eligible, current)
            const from = ids.indexOf(id)
            const to = from + direction
            if (from < 0 || to < 0 || to >= ids.length) return current
            ;[ids[from], ids[to]] = [ids[to], ids[from]]
            return { ...current, order: ids }
          }),
        /** Move a note to position `index` among the others. */
        place: (id: string, index: number) =>
          update((current) => {
            const ids = orderedIds(eligible, current).filter((other) => other !== id)
            ids.splice(Math.max(0, Math.min(index, ids.length)), 0, id)
            return { ...current, order: ids }
          }),
        remove: (id: string) =>
          update((current) => ({ ...current, removed: [...new Set([...current.removed, id])] })),
      }
    },
    [review, setReview],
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
      reviewView,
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
      reviewView,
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
