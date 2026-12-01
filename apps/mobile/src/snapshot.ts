// Snapshots: a copy of a read, saved as a new note, either as Markdown or as a PDF.

import * as Print from 'expo-print'
import { notebookMarkdown, type Note } from '@grail/core'
import type { Data } from './data'
import { imageDataUri } from './store'
import { parseBlocks, type Block } from './markdownBlocks.ts'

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

/** Markdown to HTML for the PDF, using the same block parser as the in-app renderer. */
function markdownToHtml(markdown: string, pictures: Map<string, string> = new Map()): string {
  const html: string[] = []
  let openList: 'ul' | 'ol' | null = null
  for (const block of parseBlocks(markdown)) {
    // Consecutive list items share one <ul> or <ol>.
    const list = block.type === 'listItem' ? (block.number === null ? 'ul' : 'ol') : null
    if (openList && list !== openList) html.push(`</${openList}>`)
    if (list && list !== openList) html.push(`<${list}>`)
    openList = list
    html.push(blockHtml(block, pictures))
  }
  if (openList) html.push(`</${openList}>`)
  return html.filter(Boolean).join('\n')
}

function blockHtml(block: Block, pictures: Map<string, string>): string {
  switch (block.type) {
    case 'heading':
      return `<h${block.level}>${inlineHtml(block.text)}</h${block.level}>`
    case 'paragraph':
      return `<p>${inlineHtml(block.text)}</p>`
    case 'listItem':
      return `<li>${inlineHtml(block.text)}</li>`
    case 'quote':
      return `<blockquote>${inlineHtml(block.text)}</blockquote>`
    case 'code':
      return `<pre>${escapeHtml(block.text)}</pre>`
    case 'rule':
      return '<hr/>'
    case 'table':
      return tableHtml(block.rows)
    case 'image': {
      // Only pictures from the notes folder are embedded; anything else is left out of the PDF.
      const src = pictures.get(block.src)
      return src ? `<p><img src="${src}"/></p>` : ''
    }
  }
}
