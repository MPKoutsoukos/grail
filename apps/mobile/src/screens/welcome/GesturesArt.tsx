import { useEffect } from 'react'
import { Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { styles } from '../../ui'
import { alpha, fonts, useTheme } from '../../theme'
import { TourFrame } from './TourArt'
import { useReveal } from './useReveal'

const ROWS = ['Saw a fox on the platform at six.', 'A map of every stop.', 'Each stop, one chapter.']

// One gesture per stage, with a pause (row -1) between them. dx 0 on a row means a long-press.
const STAGES = [
  { row: -1, dx: 0, hint: '' },
  { row: 0, dx: -96, hint: 'Swipe left: delete (to #deleted)' },
  { row: -1, dx: 0, hint: '' },
  { row: 2, dx: 96, hint: 'Swipe right: pick it up, then tap a gap to place it' },
  { row: -1, dx: 0, hint: '' },
  { row: 1, dx: 0, hint: 'Long-press: edit, move up or down, or take it out of the read' },
]

/** Page 3: the Read screen's swipe and long-press gestures, played on a loop. */
export function GesturesArt() {
  const { colors } = useTheme()
  const stage = STAGES[useReveal(STAGES.length - 1, 1300, 500, true)]
  return (
    <TourFrame>
      {ROWS.map((text, i) => {
        const active = stage.row === i
        return (
          <GestureRow
            key={text}
            text={text}
            dx={active ? stage.dx : 0}
            pressed={active && stage.dx === 0}
            swipe={!active || stage.dx === 0 ? null : stage.dx < 0 ? 'left' : 'right'}
          />
        )
      })}
      <Text
        style={{
          fontFamily: fonts.mono,
          fontSize: 13,
          lineHeight: 19,
          color: colors.accentLight,
          minHeight: 38,
          marginTop: 4,
        }}
      >
        {stage.hint}
      </Text>
    </TourFrame>
  )
}

function GestureRow({
  text,
  dx,
  pressed,
  swipe,
}: {
  text: string
  dx: number
  pressed: boolean
  swipe: 'left' | 'right' | null
}) {
  const { colors, body } = useTheme()
  const translateX = useSharedValue(0)
  const scale = useSharedValue(1)
  useEffect(() => {
    translateX.value = withTiming(dx, { duration: 420 })
  }, [dx, translateX])
  useEffect(() => {
    scale.value = withTiming(pressed ? 0.96 : 1, { duration: 260 })
  }, [pressed, scale])
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }))

  const behind = swipe === 'left' ? '#5f0000' : swipe === 'right' ? alpha(colors.accent, 0.35) : 'transparent'
  return (
    <View style={{ overflow: 'hidden' }}>
      {/* What the swipe uncovers: "delete" on the right, "move" on the left. */}
      <View
        style={[
          styles.row,
          {
            position: 'absolute',
            inset: 0,
            paddingHorizontal: 16,
            justifyContent: swipe === 'right' ? 'flex-start' : 'flex-end',
            backgroundColor: behind,
          },
        ]}
      >
        {swipe === 'left' && <Text style={[styles.small, { color: '#ffafaf' }]}>delete</Text>}
        {swipe === 'right' && <Text style={[styles.small, { color: colors.paper }]}>move</Text>}
      </View>
      <Animated.View
        style={[
          animatedStyle,
          {
            backgroundColor: pressed ? colors.inkSurface2 : colors.ink,
            paddingHorizontal: 12,
            paddingVertical: 9,
            borderWidth: 1,
            borderColor: colors.inkSurface2,
          },
        ]}
      >
        <Text style={{ fontFamily: body.regular, fontSize: 14, color: colors.paper }}>{text}</Text>
      </Animated.View>
    </View>
  )
}
