import { test } from 'node:test'
import assert from 'node:assert/strict'
import { editableSegments, joinSegments, parseRow } from './table.ts'

const NOTE = 'intro\n| A | B |\n| --- | --- |\n| 1 | 2 |\noutro'

test('parseRow splits cells and keeps escaped pipes', () => {
  assert.deepEqual(parseRow('| a | b\\|c |'), ['a', 'b|c'])
  assert.deepEqual(parseRow('a|b'), ['a', 'b'])
})

test('a table between text becomes its own segment', () => {
  assert.deepEqual(editableSegments(NOTE), [
    { kind: 'text', text: 'intro' },
    {
      kind: 'table',
      rows: [
        ['A', 'B'],
        ['1', '2'],
      ],
    },
    { kind: 'text', text: 'outro' },
  ])
})

test('short rows are padded to the header width', () => {
  const [table] = editableSegments('| A | B |\n|---|---|\n| 1 |').filter((s) => s.kind === 'table')
  assert.deepEqual(table, {
    kind: 'table',
    rows: [
      ['A', 'B'],
      ['1', ''],
    ],
  })
})

test('tables and pictures always have text around them to type in', () => {
  const kinds = editableSegments('![](a.png)\n| A |\n| --- |').map((s) => s.kind)
  assert.deepEqual(kinds, ['text', 'image', 'text', 'table', 'text'])
})

test('joining the segments gives back the same markdown', () => {
  assert.equal(joinSegments(editableSegments(NOTE)), NOTE)
  assert.equal(joinSegments(editableSegments('| A |\n| --- |')), '| A |\n| --- |')
})
