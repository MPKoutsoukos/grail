import { Alert, View } from 'react-native'
import {
  BrushCleaning,
  Circle,
  Eraser,
  Minus,
  Pencil,
  RectangleHorizontal,
  Redo2,
  Undo2,
} from 'lucide-react-native'
import { DRAWING_COLORS, DRAWING_SIZES, type Tool } from '@grail/core'
import { IconButton, Press, styles } from '../ui'
import { alpha, useTheme } from '../theme'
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
  const bar = {
    justifyContent: 'space-between',
    backgroundColor: colors.inkSurface,
    borderRadius: 18,
  } as const
  const enabledColor = (enabled: boolean) => (enabled ? colors.paperDim : alpha(colors.paperDim, 0.3))

  const confirmClear = () =>
    Alert.alert('Clear the whole drawing?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: onClear },
    ])

  return (
    <View style={{ marginHorizontal: 12, marginTop: 10, gap: 8 }}>
      <View style={[styles.row, bar, { padding: 6 }]}>
        <View style={[styles.row, { gap: 2 }]}>
          {TOOLS.map(({ tool: value, Icon, label }) => (
            <Press
              key={value}
              onPress={() => onTool(value)}
              accessibilityLabel={label}
              scale={0.9}
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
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
          <IconButton label="Undo" onPress={onUndo}>
            <Undo2 size={20} strokeWidth={STROKE} color={enabledColor(canUndo)} />
          </IconButton>
          <IconButton label="Redo" onPress={onRedo}>
            <Redo2 size={20} strokeWidth={STROKE} color={enabledColor(canRedo)} />
          </IconButton>
          <IconButton label="Clear" onPress={confirmClear}>
            <BrushCleaning size={20} strokeWidth={STROKE} color={colors.paperDim} />
          </IconButton>
        </View>
      </View>

      <View style={[styles.row, bar, { paddingVertical: 8, paddingHorizontal: 12 }]}>
        <View style={[styles.row, { gap: 10 }]}>
          {DRAWING_COLORS.map((swatch) => {
            // The eraser has no colour, so no swatch is selected while it's in use.
            const selected = color === swatch && tool !== 'eraser'
            return (
              <Press
                key={swatch}
                onPress={() => onColor(swatch)}
                accessibilityLabel={`Colour ${swatch}`}
                scale={0.85}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: swatch,
                  borderWidth: selected ? 3 : 1,
                  borderColor: selected ? colors.accentLight : 'rgba(0,0,0,0.3)',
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
                scale={0.85}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: strokeWidth === size ? colors.inkSurface2 : 'transparent',
                }}
              >
                <View style={{ width: dot, height: dot, borderRadius: 10, backgroundColor: colors.paper }} />
              </Press>
            )
          })}
        </View>
      </View>
    </View>
  )
}
