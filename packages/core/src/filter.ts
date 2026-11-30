import type { Note } from './note.ts'
import { inCategory, isDeleted, wantsDeleted } from './note.ts'

// An Obsidian-like tag query. The string is whitespace-tokenised:
//   #tag      → note belongs to category `tag`
//   word      → note's title/body/tags contain `word`
//   -#tag     → note must NOT belong to `tag`
//   -word     → note's text must NOT contain `word`
//   OR        → splits the query into alternative groups
// Within a group every term must hold (AND); a note matches if ANY group holds.

interface Term {
  negate: boolean
  tag: string | null
  text: string | null
}
type Group = Term[]

function parseTerm(raw: string): Term | null {
  let term = raw
  const negate = term.startsWith('-')
  if (negate) term = term.slice(1)
  if (!term) return null
  if (term.startsWith('#')) {
    const tag = term.slice(1).toLowerCase()
    return tag ? { negate, tag, text: null } : null
  }
  return { negate, tag: null, text: term.toLowerCase() }
}

function parseQuery(query: string): Group[] {
  const tokens = query.trim().split(/\s+/).filter(Boolean)
  const groups: Group[] = []
  let group: Group = []
  for (const token of tokens) {
    if (token.toUpperCase() === 'OR') {
      groups.push(group)
      group = []
      continue
    }
    const term = parseTerm(token)
    if (term) group.push(term)
  }
  groups.push(group)
  return groups.filter((g) => g.length > 0)
}

function textHit(note: Note, needle: string): boolean {
  return (
    note.title.toLowerCase().includes(needle) ||
    note.body.toLowerCase().includes(needle) ||
    note.tags.some((t) => t.toLowerCase().includes(needle))
  )
}

// Plain substring search over title/body/tags (empty = match all). Used by the
// Browse tab and a category's drill-in — distinct from the #tag query grammar.
// Notes in #deleted only show when the search mentions #deleted.
export function matchesText(note: Note, query: string): boolean {
  if (isDeleted(note) && !wantsDeleted(query)) return false
  const needle = query.trim().toLowerCase()
  return needle ? textHit(note, needle) : true
}

function termHolds(note: Note, t: Term): boolean {
  const hit = t.tag !== null ? inCategory(note, t.tag) : textHit(note, t.text!)
  return t.negate ? !hit : hit
}

export function isQueryActive(query: string): boolean {
  return parseQuery(query).length > 0
}

export function matchesQuery(note: Note, q: string): boolean {
  if (isDeleted(note) && !wantsDeleted(q)) return false
  const groups = parseQuery(q)
  if (groups.length === 0) return true
  return groups.some((g) => g.every((t) => termHolds(note, t)))
}

// Which category tags the query currently includes / excludes — for highlighting
// the category chip strip (flattened across OR groups; good enough for display).
export function queryTags(query: string): { include: Set<string>; exclude: Set<string> } {
  const include = new Set<string>()
  const exclude = new Set<string>()
  for (const tok of query.trim().split(/\s+/).filter(Boolean)) {
    if (tok.toUpperCase() === 'OR') continue
    const term = parseTerm(tok)
    if (term?.tag) (term.negate ? exclude : include).add(term.tag)
  }
  return { include, exclude }
}

// Toggle a category's #tag in the query string: remove it if present in either
// form (#tag or -#tag), otherwise append it as an include.
export function toggleQueryTag(query: string, name: string): string {
  const tag = `#${name.toLowerCase()}`
  const tokens = query.trim().split(/\s+/).filter(Boolean)
  const index = tokens.findIndex((t) => {
    const lower = t.toLowerCase()
    return lower === tag || lower === `-${tag}`
  })
  if (index >= 0) tokens.splice(index, 1)
  else tokens.push(tag)
  return tokens.join(' ')
}
