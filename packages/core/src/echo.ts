import { isDeleted, noteKind, type Note } from './note.ts'

const DAY = 86_400_000

/** Whole calendar days from `from` to `to`, in local time. */
export function calendarDaysBetween(from: Date, to: Date): number {
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  return Math.round((midnight(to) - midnight(from)) / DAY)
}

/**
 * The "echo": a dated note at least a week old, shown at the top of Browse. Notes written on the
 * same day of the month as today come first. The pick only changes once a day; `shuffle` picks another.
 */
export function pickEcho(notes: Note[], shuffle: number, now = new Date()): Note | null {
  const older = notes.filter(
    (note) =>
      noteKind(note) === 'dated' &&
      !isDeleted(note) &&
      note.body.trim() &&
      calendarDaysBetween(new Date(note.created), now) >= 7,
  )
  if (!older.length) return null
  const sameDay = older.filter((note) => new Date(note.created).getDate() === now.getDate())
  const pool = sameDay.length ? sameDay : older
  return pool[(Math.floor(now.getTime() / DAY) + shuffle) % pool.length]
}
