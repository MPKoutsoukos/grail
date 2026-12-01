import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseBlocks } from './markdownBlocks.ts'

test('block types', () => {
  const markdown = [
    '# Title',
    '',
    'line one',
    'line two',
    '',
    '- a',
    '1. b',
    '> q',
    '---',
    '```',
    'code',
    '```',
  ].join('\n')
  assert.deepEqual(parseBlocks(markdown), [
    { type: 'heading', level: 1, text: 'Title' },
    { type: 'paragraph', text: 'line one line two' },
    { type: 'listItem', number: null, text: 'a' },
    { type: 'listItem', number: 1, text: 'b' },
    { type: 'quote', text: 'q' },
    { type: 'rule' },
    { type: 'code', text: 'code' },
  ])
})

test('pictures and tables', () => {
  assert.deepEqual(parseBlocks('![x](p.png)'), [{ type: 'image', src: 'p.png' }])
  assert.deepEqual(parseBlocks('| A |\n| --- |\n| 1 |\nafter'), [
    { type: 'table', rows: [['A'], ['1']] },
    { type: 'paragraph', text: 'after' },
  ])
})

test('Windows line endings', () => {
  assert.deepEqual(parseBlocks('a\r\nb'), [{ type: 'paragraph', text: 'a b' }])
})
