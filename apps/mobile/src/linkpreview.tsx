// Link preview cards (title, description, image, site) under links in notes.
// Privacy: a page is only fetched when the user taps Preview and confirms, or for every link once
// "Always" is on (Settings → Link previews). For YouTube we ask YouTube's oEmbed endpoint instead of
// loading the page. Previews are cached in the app's own storage, never in the notes or snapshots.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Alert, Image, Linking, Text, View } from 'react-native'
import { Directory, File, Paths } from 'expo-file-system'
import { Press, styles } from './ui'
import { alpha, fonts, useTheme } from './theme'
import { Icon } from './icons'

export type Preview = { title: string; description: string; site: string; image: string | null; at: number }

/** A bare web address in text (trailing punctuation stays out of it). */
const URL_RE = /https?:\/\/[^\s<>()[\]"'`]+[^\s<>()[\]"'`.,;:!?]/g

export function urlsIn(text: string): string[] {
  return [...new Set([...text.matchAll(URL_RE)].map((m) => m[0]))]
}

const siteOf = (url: string) =>
  (/^https?:\/\/([^/?#:]+)/i.exec(url)?.[1] ?? url).replace(/^www\./i, '').toLowerCase()
const originOf = (url: string) => /^(https?:\/\/[^/?#]+)/i.exec(url)?.[1] ?? ''

// The "Always" setting, passed down from the app's settings.
const Ctx = createContext<{ always: boolean; setAlways: (v: boolean) => void }>({
  always: false,
  setAlways: () => {},
})
export function PreviewsProvider({
  always,
  setAlways,
  children,
}: {
  always: boolean
  setAlways: (v: boolean) => void
  children: ReactNode
}) {
  return <Ctx.Provider value={{ always, setAlways }}>{children}</Ctx.Provider>
}

// Cache: one JSON file of previews, plus their images in a folder.
const STORE = new File(Paths.document, 'link-previews.json')
const PICTURES = new Directory(Paths.document, 'link-previews')
let cache: Record<string, Preview> | null = null
const listeners = new Set<() => void>()

async function loaded(): Promise<Record<string, Preview>> {
  if (cache) return cache
  try {
    cache = STORE.exists ? JSON.parse(await STORE.text()) : {}
  } catch {
    cache = {}
  }
  return cache!
}

async function save(url: string, preview: Preview) {
  const all = await loaded()
  all[url] = preview
  try {
    if (!STORE.exists) STORE.create()
    await STORE.write(JSON.stringify(all))
  } catch {
    // Not cached: it still shows now, and is fetched again next time.
  }
  listeners.forEach((listener) => listener())
}

/** A file name for a page's preview image (djb2 hash of the URL). */
function imageFileName(url: string) {
  let hash = 5381
  for (let i = 0; i < url.length; i++) hash = ((hash << 5) + hash + url.charCodeAt(i)) | 0
  return `${(hash >>> 0).toString(16)}.img`
}

function absoluteUrl(pageUrl: string, url: string) {
  if (url.startsWith('//')) return `https:${url}`
  if (url.startsWith('/')) return originOf(pageUrl) + url
  if (/^https?:/i.test(url)) return url
  return `${originOf(pageUrl)}/${url}`
}

/** Downloads a preview image into the cache folder and returns its local URI. */
async function saveImage(pageUrl: string, imageUrl: string | null | undefined): Promise<string | null> {
  if (!imageUrl) return null
  try {
    if (!PICTURES.exists) PICTURES.create({ intermediates: true })
    const target = new File(PICTURES, imageFileName(pageUrl))
    const file = await File.downloadFileAsync(absoluteUrl(pageUrl, imageUrl), target, { idempotent: true })
    return file.uri
  } catch {
    return null
  }
}

/** fetch with a 10 second timeout. */
function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10_000)
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timeout))
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  '#39': "'",
}
/** Decodes HTML entities and collapses whitespace. */
const decodeHtml = (html: string) =>
  html
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (entity, name: string) => {
      if (name[0] !== '#') return ENTITIES[name.toLowerCase()] ?? entity
      const hex = name[1].toLowerCase() === 'x'
      return String.fromCodePoint(hex ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10))
    })
    .replace(/\s+/g, ' ')
    .trim()

/** The content of the first of these <meta> tags that the page has (attributes in either order). */
function metaContent(html: string, ...names: string[]): string {
  for (const name of names) {
    const match =
      new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i').exec(
        html,
      ) ??
      new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, 'i').exec(html)
    if (match?.[1]) return decodeHtml(match[1])
  }
  return ''
}

async function fetchPreview(url: string): Promise<Preview> {
  const site = siteOf(url)
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(site)) {
    const response = await fetchWithTimeout(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
    )
    if (response.ok) {
      const video = await response.json()
      return {
        title: String(video.title ?? ''),
        description: String(video.author_name ?? ''),
        site: 'YouTube',
        image: await saveImage(url, video.thumbnail_url),
        at: Date.now(),
      }
    }
  }
  const response = await fetchWithTimeout(url, {
    headers: { Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en' },
  })
  if (!response.ok) throw new Error(`The page answered ${response.status}`)
  const type = response.headers.get('content-type') ?? ''
  if (type.startsWith('image/')) {
    return { title: '', description: '', site, image: await saveImage(url, url), at: Date.now() }
  }
  const html = (await response.text()).slice(0, 500_000)
  const title =
    metaContent(html, 'og:title', 'twitter:title') ||
    decodeHtml(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? '')
  return {
    title,
    description: metaContent(html, 'og:description', 'twitter:description', 'description'),
    site: metaContent(html, 'og:site_name') || site,
    image: await saveImage(url, metaContent(html, 'og:image', 'og:image:url', 'twitter:image')),
    at: Date.now(),
  }
}

export function LinkCards({ urls }: { urls: string[] }) {
  return (
    <>
      {urls.slice(0, 3).map((url) => (
        <LinkCard key={url} url={url} />
      ))}
    </>
  )
}

function LinkCard({ url }: { url: string }) {
  const { colors } = useTheme()
  const { always, setAlways } = useContext(Ctx)
  // undefined while the cache loads, null when there's no preview yet
  const [preview, setPreview] = useState<Preview | null | undefined>(cache ? (cache[url] ?? null) : undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const site = siteOf(url)

  useEffect(() => {
    let live = true
    const refresh = () =>
      void loaded().then((all) => {
        if (live) setPreview(all[url] ?? null)
      })
    refresh()
    listeners.add(refresh)
    return () => {
      live = false
      listeners.delete(refresh)
    }
  }, [url])

  const load = async () => {
    setBusy(true)
    setError(null)
    try {
      await save(url, await fetchPreview(url))
    } catch (e) {
      setError(e instanceof Error && e.name !== 'AbortError' ? e.message : 'The page didn’t answer')
    } finally {
      setBusy(false)
    }
  }
  // With "Always" on, fetch as soon as we know there's no cached preview. Only reacts to those two
  // changes, not to busy/error, so a failed fetch isn't retried in a loop.
  useEffect(() => {
    if (always && preview === null && !busy && !error) void load()
  }, [always, preview])

  const ask = () =>
    Alert.alert(
      'Show a link preview?',
      `grail will fetch this page from ${site} to show its title and picture. It only goes online when you ask, and sends nothing but the request for that page.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Always',
          onPress: () => {
            setAlways(true)
            void load()
          },
        },
        { text: 'Show', onPress: () => void load() },
      ],
    )

  const open = () => void Linking.openURL(url)
  const frame = {
    marginVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.inkSurface,
    overflow: 'hidden' as const,
    borderWidth: 1,
    borderColor: colors.inkSurface2,
  }

  if (preview) {
    return (
      <Press onPress={open} scale={0.98} style={frame}>
        {preview.image ? (
          <Image
            source={{ uri: preview.image }}
            style={{ width: '100%', aspectRatio: 1.91, backgroundColor: colors.inkSurface2 }}
            resizeMode="cover"
          />
        ) : null}
        <View style={{ padding: 12, gap: 3 }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 11,
              letterSpacing: 0.6,
              color: colors.paperDimmer,
              textTransform: 'uppercase',
            }}
          >
            {preview.site}
          </Text>
          {preview.title ? (
            <Text
              numberOfLines={2}
              style={{ fontFamily: fonts.serifMedium, fontSize: 16, lineHeight: 21, color: colors.paper }}
            >
              {preview.title}
            </Text>
          ) : null}
          {preview.description ? (
            <Text
              numberOfLines={2}
              style={{ fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.paperDim }}
            >
              {preview.description}
            </Text>
          ) : null}
        </View>
      </Press>
    )
  }
  return (
    <View style={[frame, styles.row, { padding: 12, gap: 10 }]}>
      <Press onPress={open} style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: colors.paper }}>{site}</Text>
        <Text
          numberOfLines={1}
          style={{ fontFamily: fonts.sans, fontSize: 12, color: error ? '#f87171' : colors.paperDimmer }}
        >
          {error ?? url}
        </Text>
      </Press>
      <Press
        onPress={busy ? undefined : error ? () => void load() : ask}
        haptic
        style={[
          styles.row,
          {
            gap: 6,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 12,
            backgroundColor: alpha(colors.accent, 0.14),
          },
        ]}
      >
        {busy ? (
          <Icon.spinner color={colors.accentLight} size={16} />
        ) : (
          <Icon.eye color={colors.accentLight} size={16} />
        )}
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 12.5, color: colors.accentLight }}>
          {busy ? 'Fetching…' : error ? 'Try again' : 'Preview'}
        </Text>
      </Press>
    </View>
  )
}
