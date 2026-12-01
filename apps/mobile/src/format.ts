// The editor toolbar's markdown formatting, as plain text operations.

import { emptyTable, tableMarkdown } from './table.ts'

export type Format = 'Bold' | 'Italic' | 'Heading' | 'List' | 'Quote' | 'Tag' | 'Table'

export interface Formatted {
  text: string
  /** Where the selection should go afterwards; undefined leaves the cursor to the text field. */
  selection?: { start: number; end: number }
}

/** Applies a format to the selection [start, end) of `text`. */
export function applyFormat(text: string, start: number, end: number, format: Format): Formatted {
  const wrap = (open: string, close = open): Formatted => ({
    text: text.slice(0, start) + open + text.slice(start, end) + close + text.slice(end),
    selection: { start: start + open.length, end: end + open.length },
  })
  const prefixLine = (prefix: string): Formatted => {
    const lineStart = text.lastIndexOf('\n', start - 1) + 1
    return {
      text: text.slice(0, lineStart) + prefix + text.slice(lineStart),
      selection: { start: start + prefix.length, end: end + prefix.length },
    }
  }

  switch (format) {
    case 'Bold':
      return wrap('**')
    case 'Italic':
      return wrap('*')
    case 'Heading':
      return prefixLine('## ')
    case 'List':
      return prefixLine('- ')
    case 'Quote':
      return prefixLine('> ')
    case 'Tag':
      return wrap('#', '')
    case 'Table': {
      // A table needs lines of its own.
      const before = text.slice(0, start)
      const after = text.slice(end)
      const newlineBefore = before && !before.endsWith('\n') ? '\n' : ''
      const newlineAfter = after && !after.startsWith('\n') ? '\n' : ''
      return { text: before + newlineBefore + tableMarkdown(emptyTable()) + newlineAfter + after }
    }
  }
}
