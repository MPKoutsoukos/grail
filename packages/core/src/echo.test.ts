import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendarDaysBetween, pickEcho } from './echo.ts'
import type { Note } from './note.ts'

const note = (id: string, created: Date, extra: Partial<Note> = {}): Note => ({
  id,
  type: 'text',
  title: '2026-01-01 10:00',
  body: `note ${id}`,
  tags: [],
  created: created.getTime(),
  updated: created.getTime(),
  ...extra,
})

const now = new Date(2026, 10, 30, 12, 0)

test('calendar days ignore the time of day', () => {
  assert.equal(calendarDaysBetween(new Date(2026, 10, 29, 23, 59), new Date(2026, 10, 30, 0, 1)), 1)
  assert.equal(calendarDaysBetween(new Date(2026, 10, 30, 1), new Date(2026, 10, 30, 23)), 0)
})

test('only dated notes at least a week old, not deleted and not empty', () => {
  const notes = [
    note('recent', new Date(2026, 10, 25)),
    note('deleted', new Date(2026, 9, 1), { tags: ['deleted'] }),
    note('empty', new Date(2026, 9, 2), { body: ' ' }),
    note('loose', new Date(2026, 9, 3), { title: 'Shopping' }),
    note('old', new Date(2026, 9, 4)),
  ]
  assert.equal(pickEcho(notes, 0, now)?.id, 'old')
  assert.equal(pickEcho(notes.slice(0, 4), 0, now), null)
})

test('a note from the same day of the month comes first', () => {
  const notes = [
    note('a', new Date(2026, 8, 3)),
    note('b', new Date(2026, 8, 30)),
    note('c', new Date(2026, 7, 5)),
  ]
  for (let shuffle = 0; shuffle < 3; shuffle++) assert.equal(pickEcho(notes, shuffle, now)?.id, 'b')
})

test('shuffle picks the next one, and the pick is the same all day', () => {
  const notes = [note('a', new Date(2026, 8, 3)), note('b', new Date(2026, 8, 4))]
  const first = pickEcho(notes, 0, now)?.id
  assert.notEqual(pickEcho(notes, 1, now)?.id, first)
  assert.equal(pickEcho(notes, 0, new Date(2026, 10, 30, 23, 0))?.id, first)
})
