import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ago, dateGroup, dayLabel, sameDay } from './dates.ts'

const now = new Date(2026, 10, 30, 12, 0) // Monday 30 November 2026, noon
const hoursAgo = (hours: number) => now.getTime() - hours * 3_600_000

test('ago', () => {
  const at = now.getTime()
  assert.equal(ago(at - 20_000, at), 'just now')
  assert.equal(ago(at - 5 * 60_000, at), '5 min ago')
  assert.equal(ago(hoursAgo(3), at), '3 h ago')
  assert.equal(ago(hoursAgo(12 * 24), at), '12 d ago')
  assert.equal(ago(new Date(2026, 0, 5).getTime(), at, 'en-GB'), '5 Jan 2026')
})

test('dateGroup', () => {
  assert.equal(dateGroup(hoursAgo(11), now), 'Today') // 01:00 the same day
  assert.equal(dateGroup(hoursAgo(13), now), 'Yesterday') // 23:00 the day before
  assert.equal(dateGroup(hoursAgo(5 * 24), now), 'This week')
  assert.equal(dateGroup(new Date(2026, 10, 2).getTime(), now), 'This month')
  assert.equal(dateGroup(new Date(2026, 9, 2).getTime(), now, 'en-GB'), 'October 2026')
})

test('dayLabel shows the year only for other years', () => {
  assert.equal(dayLabel(new Date(2026, 10, 3).getTime(), now, 'en-GB'), '3 Nov')
  assert.equal(dayLabel(new Date(2025, 10, 3).getTime(), now, 'en-GB'), '3 Nov 2025')
})

test('sameDay', () => {
  assert.ok(sameDay(new Date(2026, 10, 3, 0, 1).getTime(), new Date(2026, 10, 3, 23, 59).getTime()))
  assert.ok(!sameDay(new Date(2026, 10, 3, 23, 59).getTime(), new Date(2026, 10, 4, 0, 1).getTime()))
})
