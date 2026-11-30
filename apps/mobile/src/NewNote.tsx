import type { NoteType } from '@grail/core'
import { useTheme } from './theme'
import { Icon, NoteTypeIcon } from './icons'
import { Press, Row, Sheet } from './ui'

export function NewNoteButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={onPress}
      haptic
      scale={0.95}
      accessibilityLabel="Create"
      style={{
        position: 'absolute',
        right: 20,
        bottom: 20,
        width: 64,
        height: 64,
        borderRadius: 22,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: colors.accent,
        shadowOpacity: 0.5,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      }}
    >
      <Icon.plus color={colors.onAccent} size={28} strokeWidth={2} />
    </Press>
  )
}

const NOTE_TYPES = [
  { type: 'text', label: 'Fragment', hint: 'Write — titled with the date and time' },
  { type: 'drawing', label: 'Drawing', hint: 'Sketch a map, a diagram, a face' },
  { type: 'media', label: 'Image', hint: 'Keep a reference picture' },
] as const

export function NewNoteSheet({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean
  onClose: () => void
  onPick: (type: NoteType) => void
}) {
  const { colors } = useTheme()
  return (
    <Sheet visible={visible} onClose={onClose}>
      {NOTE_TYPES.map(({ type, label, hint }) => (
        <Row
          key={type}
          icon={<NoteTypeIcon type={type} color={colors.accentLight} size={22} />}
          title={label}
          hint={hint}
          onPress={() => onPick(type)}
        />
      ))}
    </Sheet>
  )
}
