import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  absoluteUrl,
  decodeHtml,
  imageFileName,
  isYouTube,
  metaContent,
  siteOf,
  summarizePage,
  urlsIn,
} from './links.ts'

test('urlsIn finds each address once and leaves trailing punctuation out', () => {
  const text = 'See https://example.com/a, and (https://example.com/b). Again: https://example.com/a!'
  assert.deepEqual(urlsIn(text), ['https://example.com/a', 'https://example.com/b'])
  assert.deepEqual(urlsIn('no links here'), [])
})

test('siteOf and isYouTube', () => {
  assert.equal(siteOf('https://www.Example.com:8080/page?x=1'), 'example.com')
  assert.ok(isYouTube('https://www.youtube.com/watch?v=abc'))
  assert.ok(isYouTube('https://youtu.be/abc'))
  assert.ok(!isYouTube('https://notyoutube.com/x'))
})

test('absoluteUrl resolves the usual kinds of links', () => {
  const page = 'https://example.com/blog/post'
  assert.equal(absoluteUrl(page, '//cdn.example.com/a.png'), 'https://cdn.example.com/a.png')
  assert.equal(absoluteUrl(page, '/img/a.png'), 'https://example.com/img/a.png')
  assert.equal(absoluteUrl(page, 'http://other.com/a.png'), 'http://other.com/a.png')
  assert.equal(absoluteUrl(page, 'a.png'), 'https://example.com/a.png')
})

test('decodeHtml handles named and numeric entities', () => {
  assert.equal(decodeHtml('Tom &amp; Jerry&#39;s  &#x263A;\n show'), "Tom & Jerry's ☺ show")
  assert.equal(decodeHtml('&unknown;'), '&unknown;')
})

test('metaContent reads attributes in either order, first name that exists wins', () => {
  const html = `<meta content="Second" name="description"><meta property="og:description" content="First &amp; best">`
  assert.equal(metaContent(html, 'og:description', 'description'), 'First & best')
  assert.equal(metaContent(html, 'twitter:description', 'description'), 'Second')
  assert.equal(metaContent(html, 'og:image'), '')
})

test('summarizePage prefers Open Graph tags and falls back to <title> and the site name', () => {
  const rich = `<title>Plain title</title>
    <meta property="og:title" content="OG title">
    <meta property="og:site_name" content="Example News">
    <meta property="og:image" content="/cover.jpg">`
  assert.deepEqual(summarizePage('https://example.com/story', rich), {
    title: 'OG title',
    description: '',
    site: 'Example News',
    imageUrl: 'https://example.com/cover.jpg',
  })
  assert.deepEqual(summarizePage('https://www.example.com/x', '<title> Just a\ntitle </title>'), {
    title: 'Just a title',
    description: '',
    site: 'example.com',
    imageUrl: null,
  })
})

test('image file names are stable and differ per page', () => {
  assert.equal(imageFileName('https://a.com'), imageFileName('https://a.com'))
  assert.notEqual(imageFileName('https://a.com'), imageFileName('https://b.com'))
  assert.match(imageFileName('https://a.com'), /^[0-9a-f]+\.img$/)
})
