// Snapshots: a copy of a read, saved as a new note, either as Markdown or as a PDF.

import * as Print from 'expo-print'
import { notebookMarkdown, type Note } from '@grail/core'
import type { Data } from './data'
import { imageDataUri } from './store'
import { parseRow, tableStartsAt } from './table'

export type SnapshotKind = 'md' | 'pdf'

/** Saves `notes` as a snapshot note and returns its id and title. Throws if the PDF can't be made. */
export async function saveSnapshot(
  data: Data,
  notebook: string | null,
  notes: Note[],
  kind: SnapshotKind,
): Promise<{ id: string; title: string }> {
  const home = data.home
  if (!home) throw new Error('No notes folder is open')

  const id = String(Date.now())
  const heading = notebook ? `#${notebook}` : 'Notebook'
  const date = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
  // The date in the title tells several snapshots of the same notebook apart.
  const title = `${heading} · snapshot · ${date}`
  const markdown = notebookMarkdown(heading, notes)
  const snapshot: Note = {
    id,
    type: 'snapshot',
    title,
    body: '',
    tags: [],
    created: Date.now(),
    updated: Date.now(),
  }

  if (kind === 'md') {
    await data.saveNote({ ...snapshot, body: markdown })
    return { id, title }
  }

  const pictures = await loadPictures(notes)
  const html = `<html><head><meta charset="utf-8"/><style>${PDF_STYLE}</style></head><body>${markdownToHtml(markdown, pictures)}</body></html>`
  const { base64 } = await Print.printToFileAsync({ html, base64: true })
  if (!base64) throw new Error('The PDF came back empty')
  const pdf = await home.saveImage(`${id}.pdf`, `data:application/pdf;base64,${base64}`)
  await data.saveNote({ ...snapshot, mediaPath: pdf })
  return { id, title }
}

/** Every note's picture as a data URI, so the PDF embeds them. */
async function loadPictures(notes: Note[]): Promise<Map<string, string>> {
  const pictures = new Map<string, string>()
  for (const note of notes) {
    const name = note.drawingPath ?? note.mediaPath
    if (!name || pictures.has(name)) continue
    const uri = await imageDataUri(name)
    if (uri) pictures.set(name, uri)
  }
  return pictures
}

const PDF_STYLE = `
  body { font-family: Georgia, serif; line-height: 1.6; max-width: 42em; margin: 0 auto; padding: 2em 1em; color: #1c1917 }
  h1, h2, h3 { line-height: 1.3 }
  img { max-width: 100%; border-radius: 8px; margin: .6em 0 }
  pre { white-space: pre-wrap; background: #f5f5f4; padding: 1em; border-radius: 8px }
  code { font-family: monospace }
  table { border-collapse: collapse }
  th, td { border: 1px solid #d6d3d1; padding: 4px 10px }
  th { background: #f5f5f4 }
`

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const inlineHtml = (text: string) =>
  escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')

function tableHtml(rows: string[][]): string {
  const [header, ...body] = rows
  const head = `<tr>${header.map((cell) => `<th>${inlineHtml(cell)}</th>`).join('')}</tr>`
  const rest = body.map((row) => `<tr>${row.map((cell) => `<td>${inlineHtml(cell)}</td>`).join('')}</tr>`)
  return `<table>${head}${rest.join('')}</table>`
}

/** Just enough Markdown to HTML for the PDF: headings, lists, quotes, code, tables and pictures. */
function markdownToHtml(markdown: string, pictures: Map<string, string> = new Map()): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  let paragraph: string[] = []
  let list: 'ul' | 'ol' | null = null

  const closeBlock = () => {
    if (paragraph.length) {
      out.push(`<p>${inlineHtml(paragraph.join(' '))}</p>`)
      paragraph = []
    }
    if (list) {
      out.push(`</${list}>`)
      list = null
    }
  }
  const listItem = (kind: 'ul' | 'ol', text: string) => {
    if (list !== kind) {
      closeBlock()
      out.push(`<${kind}>`)
      list = kind
    }
    out.push(`<li>${inlineHtml(text)}</li>`)
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    let match: RegExpExecArray | null

    if (!line) {
      closeBlock()
    } else if ((match = /^(#{1,6})\s+(.*)$/.exec(line))) {
      closeBlock()
      const level = match[1].length
      out.push(`<h${level}>${inlineHtml(match[2])}</h${level}>`)
    } else if (tableStartsAt(lines, i)) {
      closeBlock()
      const header = parseRow(lines[i])
      const rows = [header]
      i += 2 // skip the header and the |---| line
      while (i < lines.length && lines[i].trimStart().startsWith('|')) {
        const cells = parseRow(lines[i])
        rows.push(header.map((_, col) => cells[col] ?? ''))
        i++
      }
      i-- // the for loop steps past the last row
      out.push(tableHtml(rows))
    } else if ((match = /^\*([^*]+)\*$/.exec(line))) {
      closeBlock()
      out.push(`<p><em>${inlineHtml(match[1])}</em></p>`)
    } else if ((match = /^!\[[^\]]*\]\(([^)\s]+)\)\s*$/.exec(line))) {
      closeBlock()
      const src = pictures.get(match[1])
      if (src) out.push(`<p><img src="${src}"/></p>`)
    } else if ((match = /^[-*+]\s+(.*)$/.exec(line))) {
      listItem('ul', match[1])
    } else if ((match = /^(\d+)[.)]\s+(.*)$/.exec(line))) {
      listItem('ol', match[2])
    } else if (line.startsWith('```')) {
      closeBlock()
      const code: string[] = []
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i])
      out.push(`<pre>${escapeHtml(code.join('\n'))}</pre>`)
    } else if (/^([-*_])(\s*\1){2,}$/.test(line)) {
      closeBlock()
      out.push('<hr/>')
    } else if ((match = /^>\s?(.*)$/.exec(line))) {
      closeBlock()
      out.push(`<blockquote>${inlineHtml(match[1])}</blockquote>`)
    } else {
      paragraph.push(line)
    }
  }
  closeBlock()
  return out.join('\n')
}
