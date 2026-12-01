import type { NoteType } from '@grail/core'
import { Row, Sheet } from './ui'

const NOTE_TYPES = [
  { type: 'text', label: 'Fragment', hint: 'Write. Titled with the date and time.' },
  { type: 'drawing', label: 'Drawing', hint: 'Sketch a map, a diagram, a face.' },
  { type: 'media', label: 'Image', hint: 'Keep a reference picture.' },
] as const

/** The menu behind "+ new" in the status bar. */
export function NewNoteSheet({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean
  onClose: () => void
  onPick: (type: NoteType) => void
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="New">
      {NOTE_TYPES.map(({ type, label, hint }) => (
        <Row key={type} title={label} hint={hint} onPress={() => onPick(type)} />
      ))}
    </Sheet>
  )
}
