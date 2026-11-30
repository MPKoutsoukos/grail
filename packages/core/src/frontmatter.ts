// A small YAML-frontmatter codec, enough for grail notes. It reads everything
// gray-matter/js-yaml ever wrote for grail (quoted or plain scalars, numbers,
// booleans, block lists and flow lists) and writes output any YAML reader accepts.
// No dependencies, so it runs the same in Node, the browser and React Native.

export type FmValue = string | number | boolean | null | FmValue[]
export type Frontmatter = Record<string, FmValue>

const FENCE = /^---[ \t]*$/

function unquoteSingle(quoted: string) {
  return quoted.slice(1, -1).replace(/''/g, "'")
}

function parseScalar(raw: string): FmValue {
  const value = raw.trim()
  if (value === '' || value === '~' || value === 'null') return null
  if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) return unquoteSingle(value)
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    try {
      return JSON.parse(value) as string
    } catch {
      return value.slice(1, -1)
    }
  }
  if (value === 'true') return true
  if (value === 'false') return false
  if (/^[-+]?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(value)) return Number(value)
  return value.replace(/\s+#.*$/, '') // trailing comment
}

// Split a flow list body on commas that aren't inside quotes.
function splitFlow(body: string): string[] {
  const items: string[] = []
  let item = ''
  let quote: string | null = null
  for (let i = 0; i < body.length; i++) {
    const char = body[i]
    if (quote) {
      item += char
      if (char === quote && !(quote === '"' && body[i - 1] === '\\')) quote = null
    } else if (char === '"' || char === "'") {
      quote = char
      item += char
    } else if (char === ',') {
      items.push(item)
      item = ''
    } else item += char
  }
  if (item.trim()) items.push(item)
  return items
}

function parseValue(raw: string): FmValue {
  const value = raw.trim()
  if (value.startsWith('[') && value.endsWith(']')) return splitFlow(value.slice(1, -1)).map(parseScalar)
  return parseScalar(value)
}

export function parseFrontmatter(text: string): { data: Frontmatter; body: string } {
  const src = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n')
  const lines = src.split('\n')
  if (!FENCE.test(lines[0] ?? '')) return { data: {}, body: src }
  const end = lines.findIndex((l, i) => i > 0 && FENCE.test(l))
  if (end < 0) return { data: {}, body: src }

  const data: Frontmatter = {}
  let listKey: string | null = null
  for (const line of lines.slice(1, end)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    const item = /^\s*-\s?(.*)$/.exec(line)
    if (item && listKey) {
      const list = Array.isArray(data[listKey]) ? (data[listKey] as FmValue[]) : (data[listKey] = [])
      list.push(parseScalar(item[1]))
      continue
    }
    const kv = /^([A-Za-z_][\w-]*)\s*:(.*)$/.exec(line)
    if (!kv) continue
    const [, key, rest] = kv
    // A bare `key:` is null in YAML, unless block-list items follow it.
    if (rest.trim() === '') {
      data[key] = null
      listKey = key
    } else {
      data[key] = parseValue(rest)
      listKey = null
    }
  }
  return { data, body: lines.slice(end + 1).join('\n') }
}

const PLAIN = /^[A-Za-z0-9À-῿぀-￯_./()-][^:#\n]*$/

function formatScalar(value: FmValue): string {
  if (value === null) return 'null'
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return `[${value.map(formatScalar).join(', ')}]`
  const needsQuote =
    !PLAIN.test(value) ||
    value !== value.trim() ||
    /^(true|false|null|~|yes|no|on|off)$/i.test(value) ||
    /^[-+]?\d/.test(value) ||
    value.includes(', ') ||
    /[\[\]{}]/.test(value)
  return needsQuote ? JSON.stringify(value) : value
}

export function stringifyFrontmatter(data: Frontmatter, body: string): string {
  const yaml = Object.entries(data)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${formatScalar(v)}`)
    .join('\n')
  const content = body.endsWith('\n') ? body : `${body}\n`
  return `---\n${yaml}\n---\n${content}`
}
