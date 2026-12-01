import { Alert, Text, View } from 'react-native'
import { Circle, Eraser, Minus, Pencil, RectangleHorizontal } from 'lucide-react-native'
import { DRAWING_COLORS, DRAWING_SIZES, type Tool } from '@grail/core'
import { Press, styles } from '../ui'
import { useTheme } from '../theme'
import { STROKE } from '../icons'

const TOOLS: { tool: Tool; Icon: typeof Pencil; label: string }[] = [
  { tool: 'pen', Icon: Pencil, label: 'Pen' },
  { tool: 'eraser', Icon: Eraser, label: 'Eraser' },
  { tool: 'line', Icon: Minus, label: 'Line' },
  { tool: 'rect', Icon: RectangleHorizontal, label: 'Rectangle' },
  { tool: 'ellipse', Icon: Circle, label: 'Ellipse' },
]

/** The two rows under the canvas: tools and undo/redo/clear, then colours and sizes. */
export function DrawToolbar({
  tool,
  color,
  strokeWidth,
  canUndo,
  canRedo,
  onTool,
  onColor,
  onStrokeWidth,
  onUndo,
  onRedo,
  onClear,
}: {
  tool: Tool
  color: string
  strokeWidth: number
  canUndo: boolean
  canRedo: boolean
  onTool: (tool: Tool) => void
  onColor: (color: string) => void
  onStrokeWidth: (width: number) => void
  onUndo: () => void
  onRedo: () => void
  onClear: () => void
}) {
  const { colors } = useTheme()
  const bar = { justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.inkSurface2 } as const
  const action = (label: string, onPress: () => void, enabled = true) => (
    <Press
      onPress={onPress}
      disabled={!enabled}
      accessibilityLabel={label}
      hitSlop={6}
      style={{ paddingHorizontal: 2 }}
    >
      <Text style={[styles.text, { color: enabled ? colors.paperDim : colors.inkSurface2 }]}>[{label}]</Text>
    </Press>
  )

  const confirmClear = () =>
    Alert.alert('Clear the whole drawing?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: onClear },
    ])

  return (
    <View style={{ marginHorizontal: 12, marginTop: 8 }}>
      <View style={[styles.row, bar, { paddingVertical: 4, flexWrap: 'wrap', rowGap: 4 }]}>
        <View style={[styles.row, { gap: 2 }]}>
          {TOOLS.map(({ tool: value, Icon, label }) => (
            <Press
              key={value}
              onPress={() => onTool(value)}
              accessibilityLabel={label}
              style={{
                width: 38,
                height: 38,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: tool === value ? colors.accent : 'transparent',
              }}
            >
              <Icon
                size={20}
                strokeWidth={STROKE}
                color={tool === value ? colors.onAccent : colors.paperDim}
              />
            </Press>
          ))}
        </View>
        <View style={[styles.row, { gap: 2 }]}>
          {action('undo', onUndo, canUndo)}
          {action('redo', onRedo, canRedo)}
          {action('clear', confirmClear)}
        </View>
      </View>

      <View style={[styles.row, bar, { paddingVertical: 8 }]}>
        <View style={[styles.row, { gap: 10 }]}>
          {DRAWING_COLORS.map((swatch) => {
            // The eraser has no colour, so no swatch is selected while it's in use.
            const selected = color === swatch && tool !== 'eraser'
            return (
              <Press
                key={swatch}
                onPress={() => onColor(swatch)}
                accessibilityLabel={`Colour ${swatch}`}
                style={{
                  width: 28,
                  height: 28,
                  backgroundColor: swatch,
                  borderWidth: selected ? 3 : 0,
                  borderColor: colors.paper,
                }}
              />
            )
          })}
        </View>
        <View style={[styles.row, { gap: 4 }]}>
          {DRAWING_SIZES.map((size) => {
            const dot = Math.min(size, 14) + 3
            return (
              <Press
                key={size}
                onPress={() => onStrokeWidth(size)}
                accessibilityLabel={`Size ${size}`}
                style={{
                  width: 30,
                  height: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: strokeWidth === size ? colors.inkSurface2 : 'transparent',
                }}
              >
                <View style={{ width: dot, height: dot, backgroundColor: colors.paper }} />
              </Press>
            )
          })}
        </View>
      </View>
    </View>
  )
}
