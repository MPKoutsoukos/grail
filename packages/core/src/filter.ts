import type { Note } from './note.ts'
import { hasTag, isDeleted, wantsDeleted } from './note.ts'

// Tag queries, as typed in the Tags search. Words are separated by spaces:
//   #tag    the note has the tag
//   word    the title, text or tags contain `word`
//   -#tag   the note doesn't have the tag
//   -word   the text doesn't contain `word`
//   OR      starts another group
// A note matches when every term of at least one group holds.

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

// Plain text search over title, text and tags (an empty search matches everything), used in Browse and
// on a tag's page. Unlike matchesQuery it has no #tag syntax. Notes in #deleted only show when the
// search mentions #deleted.
export function matchesText(note: Note, query: string): boolean {
  if (isDeleted(note) && !wantsDeleted(query)) return false
  const needle = query.trim().toLowerCase()
  return needle ? textHit(note, needle) : true
}

function termHolds(note: Note, term: Term): boolean {
  const hit = term.tag !== null ? hasTag(note, term.tag) : textHit(note, term.text!)
  return term.negate ? !hit : hit
}

export function isQueryActive(query: string): boolean {
  return parseQuery(query).length > 0
}

export function matchesQuery(note: Note, query: string): boolean {
  if (isDeleted(note) && !wantsDeleted(query)) return false
  const groups = parseQuery(query)
  if (groups.length === 0) return true
  return groups.some((group) => group.every((term) => termHolds(note, term)))
}

// The tags the query asks for and the ones it excludes, across all OR groups, for highlighting tag
// chips.
export function queryTags(query: string): { include: Set<string>; exclude: Set<string> } {
  const include = new Set<string>()
  const exclude = new Set<string>()
  for (const token of query.trim().split(/\s+/).filter(Boolean)) {
    if (token.toUpperCase() === 'OR') continue
    const term = parseTerm(token)
    if (term?.tag) (term.negate ? exclude : include).add(term.tag)
  }
  return { include, exclude }
}

// Clicking a tag chip: takes the tag out of the query if it's there (as #tag or -#tag), otherwise adds it.
export function toggleQueryTag(query: string, name: string): string {
  const tag = `#${name.toLowerCase()}`
  const tokens = query.trim().split(/\s+/).filter(Boolean)
  const index = tokens.findIndex((token) => {
    const lower = token.toLowerCase()
    return lower === tag || lower === `-${tag}`
  })
  if (index >= 0) tokens.splice(index, 1)
  else tokens.push(tag)
  return tokens.join(' ')
}
