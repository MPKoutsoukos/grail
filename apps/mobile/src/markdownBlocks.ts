// Splits markdown into blocks for the renderer in markdown.tsx. Supports what grail notes use:
// headings, paragraphs, lists, quotes, fenced code, rules, picture lines and tables.

import { IMAGE_LINE, readTable, tableStartsAt } from './table.ts'

export type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'listItem'; number: number | null; text: string }
  | { type: 'code'; text: string }
  | { type: 'rule' }
  | { type: 'image'; src: string }
  | { type: 'table'; rows: string[][] }

export function parseBlocks(markdown: string): Block[] {
  const blocks: Block[] = []
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  // Consecutive plain lines join into one paragraph.
  let paragraph: string[] = []
  const endParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join(' ') })
    paragraph = []
  }
  const add = (block: Block) => {
    endParagraph()
    blocks.push(block)
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    let match: RegExpExecArray | null

    if (line.startsWith('```')) {
      const code: string[] = []
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i])
      add({ type: 'code', text: code.join('\n') })
    } else if (!line.trim()) {
      endParagraph()
    } else if ((match = IMAGE_LINE.exec(line.trim()))) {
      add({ type: 'image', src: match[1] })
    } else if (tableStartsAt(lines, i)) {
      const table = readTable(lines, i)
      add({ type: 'table', rows: table.rows })
      i = table.end
    } else if ((match = /^(#{1,6})\s+(.*)$/.exec(line))) {
      add({ type: 'heading', level: match[1].length, text: match[2] })
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      add({ type: 'rule' })
    } else if ((match = /^>\s?(.*)$/.exec(line))) {
      add({ type: 'quote', text: match[1] })
    } else if ((match = /^\s*[-*+]\s+(.*)$/.exec(line))) {
      add({ type: 'listItem', number: null, text: match[1] })
    } else if ((match = /^\s*(\d+)[.)]\s+(.*)$/.exec(line))) {
      add({ type: 'listItem', number: Number(match[1]), text: match[2] })
    } else {
      paragraph.push(line.trim())
    }
  }
  endParagraph()
  return blocks
}
