import { test } from 'node:test'
import assert from 'node:assert/strict'
import { folderLabel } from './homeFolder.ts'

const picked = (uri: string) => folderLabel({ kind: 'folder', uri })
const STORAGE = 'content://com.android.externalstorage.documents/tree/'

test("grail's own folder", () => {
  assert.equal(folderLabel({ kind: 'app' }).title, 'grail’s own folder')
})

test('a folder in phone storage shows its path', () => {
  assert.deepEqual(picked(`${STORAGE}primary%3ADocuments%2Fgrail`), {
    title: 'Documents/grail',
    detail: 'In this phone’s storage',
  })
  assert.equal(picked(`${STORAGE}primary%3A/`).title, 'Phone storage')
})

test('a folder on an SD card', () => {
  assert.deepEqual(picked(`${STORAGE}1234-ABCD%3ANotes`), { title: 'Notes', detail: 'On the SD card' })
})

test('a folder from another app', () => {
  assert.deepEqual(picked('content://com.example.cloud/tree/root%3AShared'), {
    title: 'Shared',
    detail: 'A folder you chose',
  })
})

test('a URI that cannot be decoded falls back to showing it', () => {
  const uri = `${STORAGE}%E0%A4%A`
  assert.deepEqual(picked(uri), { title: 'A folder you chose', detail: uri })
})
