import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY_READ_ORDER,
  moveInRead,
  orderedIds,
  parseReadOrders,
  placeInRead,
  putBackInRead,
  takeOutOfRead,
} from './readOrder.ts'

// Created out of order on purpose: without a saved order, Read sorts by creation time.
const notes = [
  { id: 'c', created: 3 },
  { id: 'a', created: 1 },
  { id: 'b', created: 2 },
]

test('without a saved order, notes are oldest first', () => {
  assert.deepEqual(orderedIds(notes, EMPTY_READ_ORDER), ['a', 'b', 'c'])
})

test('a saved order comes first, new notes follow it, oldest first', () => {
  assert.deepEqual(orderedIds(notes, { order: ['c'], removed: [] }), ['c', 'a', 'b'])
})

test('taken-out notes, deleted ids and duplicates are left out', () => {
  assert.deepEqual(orderedIds(notes, { order: ['b', 'gone', 'b'], removed: ['a'] }), ['b', 'c'])
})

test('moving swaps with the neighbour, and does nothing at the ends', () => {
  assert.deepEqual(moveInRead(notes, EMPTY_READ_ORDER, 'b', -1).order, ['b', 'a', 'c'])
  assert.deepEqual(moveInRead(notes, EMPTY_READ_ORDER, 'b', 1).order, ['a', 'c', 'b'])
  assert.equal(moveInRead(notes, EMPTY_READ_ORDER, 'a', -1), EMPTY_READ_ORDER)
  assert.equal(moveInRead(notes, EMPTY_READ_ORDER, 'c', 1), EMPTY_READ_ORDER)
})

test('placing puts the note at the index among the others, clamped', () => {
  assert.deepEqual(placeInRead(notes, EMPTY_READ_ORDER, 'c', 0).order, ['c', 'a', 'b'])
  assert.deepEqual(placeInRead(notes, EMPTY_READ_ORDER, 'a', 99).order, ['b', 'c', 'a'])
  assert.deepEqual(placeInRead(notes, EMPTY_READ_ORDER, 'a', -5).order, ['a', 'b', 'c'])
})

test('taking out and putting back', () => {
  const out = takeOutOfRead(takeOutOfRead(EMPTY_READ_ORDER, 'a'), 'a')
  assert.deepEqual(out.removed, ['a'])
  assert.deepEqual(orderedIds(notes, out), ['b', 'c'])
  assert.deepEqual(putBackInRead(out, 'a').removed, [])
})

test('parsing grail-review.json, including the old single-order format', () => {
  assert.deepEqual(parseReadOrders({ order: ['x'] }), { '': { order: ['x'], removed: [] } })
  const current = { '': { order: ['x'], removed: [] }, book: { order: [], removed: ['y'] } }
  assert.deepEqual(parseReadOrders(current), current)
  assert.deepEqual(parseReadOrders(null), {})
  assert.deepEqual(parseReadOrders('nonsense'), {})
})
