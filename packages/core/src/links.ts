// Finding links in note text, and reading a link preview out of a web page's HTML. No network here:
// each app fetches and caches previews itself.

/** A bare web address in text (trailing punctuation stays out of it). */
const URL_PATTERN = /https?:\/\/[^\s<>()[\]"'`]+[^\s<>()[\]"'`.,;:!?]/g

/** Every distinct web address in the text, in order. */
export function urlsIn(text: string): string[] {
  return [...new Set([...text.matchAll(URL_PATTERN)].map((match) => match[0]))]
}

/** "https://www.Example.com/page" -> "example.com" */
export const siteOf = (url: string) =>
  (/^https?:\/\/([^/?#:]+)/i.exec(url)?.[1] ?? url).replace(/^www\./i, '').toLowerCase()

const originOf = (url: string) => /^(https?:\/\/[^/?#]+)/i.exec(url)?.[1] ?? ''

/** Resolves a link found on `pageUrl` (protocol-relative, root-relative or relative) to a full URL. */
export function absoluteUrl(pageUrl: string, url: string) {
  if (url.startsWith('//')) return `https:${url}`
  if (url.startsWith('/')) return originOf(pageUrl) + url
  if (/^https?:/i.test(url)) return url
  return `${originOf(pageUrl)}/${url}`
}

export const isYouTube = (url: string) => /(^|\.)(youtube\.com|youtu\.be)$/.test(siteOf(url))

/** A file name for a page's preview image (djb2 hash of the URL), stable across runs. */
export function imageFileName(url: string) {
  let hash = 5381
  for (let i = 0; i < url.length; i++) hash = ((hash << 5) + hash + url.charCodeAt(i)) | 0
  return `${(hash >>> 0).toString(16)}.img`
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

/** Decodes HTML entities and collapses whitespace. */
export const decodeHtml = (html: string) =>
  html
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (entity, name: string) => {
      if (name[0] !== '#') return ENTITIES[name.toLowerCase()] ?? entity
      const hex = name[1].toLowerCase() === 'x'
      return String.fromCodePoint(hex ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10))
    })
    .replace(/\s+/g, ' ')
    .trim()

/** The content of the first of these <meta> tags that the page has (attributes in either order). */
export function metaContent(html: string, ...names: string[]): string {
  for (const name of names) {
    const nameFirst = new RegExp(
      `<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']`,
      'i',
    )
    const contentFirst = new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`,
      'i',
    )
    const match = nameFirst.exec(html) ?? contentFirst.exec(html)
    if (match?.[1]) return decodeHtml(match[1])
  }
  return ''
}

export interface PageSummary {
  title: string
  description: string
  site: string
  /** Absolute URL of the preview image, if the page names one. */
  imageUrl: string | null
}

/** What a link preview shows for a page: Open Graph / Twitter tags first, then the <title>. */
export function summarizePage(pageUrl: string, html: string): PageSummary {
  const image = metaContent(html, 'og:image', 'og:image:url', 'twitter:image')
  return {
    title:
      metaContent(html, 'og:title', 'twitter:title') ||
      decodeHtml(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? ''),
    description: metaContent(html, 'og:description', 'twitter:description', 'description'),
    site: metaContent(html, 'og:site_name') || siteOf(pageUrl),
    imageUrl: image ? absoluteUrl(pageUrl, image) : null,
  }
}
