// The home: grail's notes, pictures and sidecar files on top of a FileStore.

import { bytesToDataUrl, dataUrlToBytes, extForMime } from './bytes.ts'
import {
  DELETED_TAG,
  defaultTitle,
  extractHashtags,
  hasFrontmatter,
  markdownToNote,
  noteToMarkdown,
  type Note,
} from './note.ts'
import { readText, writeText, type FileStore } from './store.ts'

export const SIDECARS = {
  review: 'grail-review.json',
  settings: 'grail-settings.json',
  views: 'grail-views.json',
} as const

/** Files grail owns. Anything else in the folder is left alone. */
export function isHomeFile(name: string): boolean {
  if (name.startsWith('.') || name.includes('/') || name.includes('\\')) return false
  return (
    /\.(md|png|jpe?g|webp|gif|pdf)$/i.test(name) ||
    name.endsWith('.scene.json') ||
    (Object.values(SIDECARS) as string[]).includes(name)
  )
}

export class Home {
  readonly store: FileStore
  private images = new Map<string, string>()

  constructor(store: FileStore) {
    this.store = store
  }

  // ---- notes ---------------------------------------------------------------
  async loadNotes(): Promise<Note[]> {
    const names = (await this.store.list()).filter((n) => n.endsWith('.md') && isHomeFile(n))
    const notes = await Promise.all(
      names.map(async (n) => {
        try {
          const raw = await readText(this.store, n)
          const time = hasFrontmatter(raw) ? undefined : (await this.store.stat?.(n).catch(() => null))?.mtime
          return markdownToNote(n, raw, time)
        } catch {
          return null
        }
      }),
    )
    return notes.filter((n): n is Note => !!n).sort((a, b) => b.created - a.created)
  }

  async readNote(id: string): Promise<Note | null> {
    try {
      return markdownToNote(`${id}.md`, await readText(this.store, `${id}.md`))
    } catch {
      return null
    }
  }

  newNote(type: Note['type'], body = ''): Note {
    const now = Date.now()
    return {
      id: String(now),
      type,
      body,
      title: defaultTitle(),
      tags: extractHashtags(body),
      created: now,
      updated: now,
    }
  }

  async saveNote(note: Note): Promise<Note> {
    // A snapshot carries no tags (so it stays out of the notebooks it copies), except #deleted.
    const tags = extractHashtags(note.body)
    const next = {
      ...note,
      tags: note.type === 'snapshot' ? tags.filter((t) => t === DELETED_TAG) : tags,
      updated: Date.now(),
    }
    const name = `${note.id}.md`
    await writeText(this.store, name, noteToMarkdown(next))
    return next
  }

  /** Removes the note and its attachments. */
  async deleteNote(note: Note) {
    const names = [`${note.id}.md`, `${note.id}.scene.json`, note.drawingPath, note.mediaPath].filter(
      (n): n is string => !!n && !n.startsWith('data:'),
    )
    await Promise.all(names.map((n) => this.store.remove(n).catch(() => {})))
    names.forEach((n) => this.images.delete(n))
  }

  // ---- attachments ---------------------------------------------------------
  async saveImage(base: string, dataUrl: string): Promise<string> {
    const { bytes, mime } = dataUrlToBytes(dataUrl)
    const name = base.includes('.') ? base : `${base}.${extForMime(mime)}`
    await this.store.write(name, bytes)
    this.images.set(name, dataUrl)
    return name
  }

  async loadImage(name: string): Promise<string> {
    if (name.startsWith('data:')) return name
    const hit = this.images.get(name)
    if (hit) return hit
    const url = bytesToDataUrl(name, await this.store.read(name))
    this.images.set(name, url)
    return url
  }

  async readScene(id: string): Promise<string | null> {
    try {
      return await readText(this.store, `${id}.scene.json`)
    } catch {
      return null
    }
  }
  async writeScene(id: string, json: string) {
    const name = `${id}.scene.json`
    await writeText(this.store, name, json)
  }

  // ---- sidecars ------------------------------------------------------------
  async readJson<T>(name: string, fallback: T): Promise<T> {
    try {
      return JSON.parse(await readText(this.store, name)) as T
    } catch {
      return fallback
    }
  }
  async writeJson(name: string, value: unknown) {
    await writeText(this.store, name, JSON.stringify(value, null, 1))
  }
}
