import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { SceneElement } from '@grail/core'
import { EMPTY_PATH, elementPath } from './paths.ts'

const element = (fields: Partial<SceneElement>): SceneElement => ({
  id: 'e',
  tool: 'pen',
  stroke: '#fff',
  strokeWidth: 2,
  ...fields,
})

test('a pen stroke is smoothed through the midpoints', () => {
  assert.equal(elementPath(element({ points: [0, 0, 10, 0, 20, 10] })), 'M0 0Q10 0 15 5L20 10')
})

test('a single tap still draws a dot', () => {
  assert.equal(elementPath(element({ points: [5, 5] })), 'M5 5L5.01 5')
})

test('nothing to draw yet', () => {
  assert.equal(elementPath(element({ points: [] })), EMPTY_PATH)
  assert.equal(elementPath(element({ tool: 'line', points: [1, 1] })), EMPTY_PATH)
})

test('a line', () => {
  assert.equal(elementPath(element({ tool: 'line', points: [1, 2, 3, 4] })), 'M1 2L3 4')
})

test('a rectangle dragged up and left is drawn the same as one dragged down and right', () => {
  const forwards = elementPath(element({ tool: 'rect', x: 0, y: 0, width: 10, height: 5 }))
  const backwards = elementPath(element({ tool: 'rect', x: 10, y: 5, width: -10, height: -5 }))
  assert.equal(forwards, 'M0 0H10V5H0Z')
  assert.equal(backwards, forwards)
})

test('an ellipse is two arcs through its left and right edges', () => {
  assert.equal(
    elementPath(element({ tool: 'ellipse', x: 0, y: 0, width: 10, height: 4 })),
    'M0 2A5 2 0 1 0 10 2A5 2 0 1 0 0 2Z',
  )
})
