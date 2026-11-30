// Splitting a note body into text, table and picture segments for the editor, and joining them back.
// Tables are GitHub-style markdown and pictures are `![](file)` lines, so the result stays plain
// markdown that the desktop app and other editors can read.

export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'image'; line: string; src: string }

const SEPARATOR_ROW = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/
const isTableRow = (line: string) => line.trimStart().startsWith('|')

/** A line that is only a picture: `![alt](file)`. */
export const IMAGE_LINE = /^!\[[^\]]*\]\(([^)\s]+)\)\s*$/

/** Cells of one `| a | b |` line. `\|` is a literal pipe inside a cell. */
export function parseRow(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '\\' && inner[i + 1] === '|') {
      cell += '|'
      i++
    } else if (inner[i] === '|') {
      cells.push(cell.trim())
      cell = ''
    } else {
      cell += inner[i]
    }
  }
  cells.push(cell.trim())
  return cells
}

/** Does a table start at line `i`? That is a `| … |` row followed by a `| --- |` separator. */
export const tableStartsAt = (lines: string[], i: number) =>
  isTableRow(lines[i]) && i + 1 < lines.length && SEPARATOR_ROW.test(lines[i + 1])

/**
 * Reads the table starting at line `start` (see tableStartsAt). Every row gets as many cells as the
 * header. Returns the rows and the index of the table's last line.
 */
export function readTable(lines: string[], start: number): { rows: string[][]; end: number } {
  const header = parseRow(lines[start])
  const rows = [header]
  let i = start + 2
  while (i < lines.length && isTableRow(lines[i])) {
    const cells = parseRow(lines[i])
    rows.push(header.map((_, column) => cells[column] ?? ''))
    i++
  }
  return { rows, end: i - 1 }
}

function splitSegments(body: string): Segment[] {
  const lines = body.split('\n')
  const segments: Segment[] = []
  let text: string[] = []
  const flushText = () => {
    if (text.length) {
      segments.push({ kind: 'text', text: text.join('\n') })
      text = []
    }
  }
  for (let i = 0; i < lines.length; i++) {
    const image = IMAGE_LINE.exec(lines[i].trim())
    if (tableStartsAt(lines, i)) {
      flushText()
      const table = readTable(lines, i)
      segments.push({ kind: 'table', rows: table.rows })
      i = table.end
    } else if (image) {
      flushText()
      segments.push({ kind: 'image', line: lines[i], src: image[1] })
    } else {
      text.push(lines[i])
    }
  }
  flushText()
  return segments
}

const escapeCell = (text: string) => text.replace(/\|/g, '\\|').replace(/\n/g, ' ')

export function tableMarkdown(rows: string[][]): string {
  const [header, ...body] = rows
  const line = (cells: string[]) => `| ${cells.map(escapeCell).join(' | ')} |`
  return [line(header), `| ${header.map(() => '---').join(' | ')} |`, ...body.map(line)].join('\n')
}

/** Joins segments back into one markdown body. Empty text at the very start or end is dropped. */
export function joinSegments(segments: Segment[]): string {
  const last = segments.length - 1
  return segments
    .filter((segment, i) => !(segment.kind === 'text' && segment.text === '' && (i === 0 || i === last)))
    .map((segment) => {
      if (segment.kind === 'text') return segment.text
      if (segment.kind === 'image') return segment.line
      return tableMarkdown(segment.rows)
    })
    .join('\n')
}

/**
 * Like splitSegments, but with a text segment before, between and after tables and pictures,
 * so there's always somewhere to type.
 */
export function editableSegments(body: string): Segment[] {
  const segments: Segment[] = []
  for (const segment of splitSegments(body)) {
    if (segment.kind !== 'text' && segments[segments.length - 1]?.kind !== 'text') {
      segments.push({ kind: 'text', text: '' })
    }
    segments.push(segment)
  }
  if (segments[segments.length - 1]?.kind !== 'text') segments.push({ kind: 'text', text: '' })
  return segments
}

export const emptyTable = (): string[][] => [
  ['', ''],
  ['', ''],
]
