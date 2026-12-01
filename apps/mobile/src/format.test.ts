import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyFormat } from './format.ts'
import { emptyTable, tableMarkdown } from './table.ts'

test('bold wraps the selection and keeps it selected', () => {
  assert.deepEqual(applyFormat('hello world', 6, 11, 'Bold'), {
    text: 'hello **world**',
    selection: { start: 8, end: 13 },
  })
})

test('a tag only adds the #', () => {
  assert.deepEqual(applyFormat('idea', 0, 4, 'Tag'), { text: '#idea', selection: { start: 1, end: 5 } })
})

test('headings, lists and quotes go at the start of the current line', () => {
  assert.deepEqual(applyFormat('one\ntwo', 5, 5, 'Heading'), {
    text: 'one\n## two',
    selection: { start: 8, end: 8 },
  })
  assert.equal(applyFormat('one\ntwo', 1, 1, 'List').text, '- one\ntwo')
  assert.equal(applyFormat('one', 3, 3, 'Quote').text, '> one')
})

test('a table goes on lines of its own', () => {
  const table = tableMarkdown(emptyTable())
  assert.deepEqual(applyFormat('ab', 1, 1, 'Table'), { text: `a\n${table}\nb` })
  assert.deepEqual(applyFormat('', 0, 0, 'Table'), { text: table })
})
