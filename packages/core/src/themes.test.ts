import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_THEME, PRESETS, currentTheme, isLight, parseTheme } from './themes.ts'

const custom = {
  id: 'mine',
  name: 'Mine',
  colors: {
    ink: '#000000',
    inkSurface: '#111111',
    inkSurface2: '#222222',
    paper: '#ffffff',
    paperDim: '#eeeeee',
    paperDimmer: '#dddddd',
    accent: '#ff0000',
    accentLight: '#ff8800',
  },
}

test('the old presets move to the terminal themes', () => {
  const old = (id: string) => ({ ...custom, id })
  assert.equal(currentTheme(old('ink')).id, 'terminal')
  assert.equal(currentTheme(old('midnight')).id, 'terminal')
  assert.equal(currentTheme(old('vellum')).id, 'terminal-light')
})

test('a saved preset gets the current colours; an imported theme is kept', () => {
  const stale = { ...PRESETS[1], colors: { ...custom.colors } }
  assert.deepEqual(currentTheme(stale), PRESETS[1])
  assert.equal(currentTheme(custom), custom)
  assert.equal(currentTheme(undefined), DEFAULT_THEME)
})

test('light and dark', () => {
  assert.equal(isLight(PRESETS[0]), false)
  assert.equal(isLight(PRESETS[1]), true)
})

test('parseTheme accepts themes without a link colour and rejects broken ones', () => {
  assert.deepEqual(parseTheme(JSON.stringify(custom)), custom)
  const withLink = { ...custom, colors: { ...custom.colors, link: '00ff00' } }
  assert.equal(parseTheme(JSON.stringify(withLink))?.colors.link, '#00ff00')
  assert.equal(parseTheme(JSON.stringify({ ...custom, colors: { ...custom.colors, ink: 'red' } })), null)
  assert.equal(parseTheme('not json'), null)
})
