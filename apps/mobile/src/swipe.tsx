// A list row that can be swiped left (delete) or right (move). The row follows the finger, and a
// light haptic tick marks the point past which letting go triggers the action. The gesture only
// starts on a sideways movement, so vertical scrolling still works.

import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import { scheduleOnRN } from 'react-native-worklets'
import * as Haptics from 'expo-haptics'
import { EASE_OUT } from './motion'
import { fonts, useTheme } from './theme'
import { Icon } from './icons'

/** How far (px) the row has to be dragged before letting go triggers the action. */
const THRESHOLD = 96

const tick = () => {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
}

export function SwipeRow({
  children,
  onLeft,
  onRight,
  rightLabel = 'Move',
}: {
  children: ReactNode
  onLeft: () => void
  onRight?: () => void
  rightLabel?: string
}) {
  const { colors } = useTheme()
  const offset = useSharedValue(0)
  // -1 or 1 once the row is dragged past the threshold to the left or right, otherwise 0.
  const armed = useSharedValue(0)
  const canRight = !!onRight

  const pan = usePanGesture({
    activeOffsetX: [-16, 16],
    failOffsetY: [-12, 12],
    onUpdate: (e) => {
      'worklet'
      // Without a right action, the row only gives a little when dragged right.
      const dx = canRight ? e.translationX : Math.min(e.translationX, 24)
      offset.value = dx
      const direction = dx < -THRESHOLD ? -1 : dx > THRESHOLD ? 1 : 0
      if (direction !== armed.value) {
        armed.value = direction
        if (direction !== 0) scheduleOnRN(tick)
      }
    },
    onDeactivate: () => {
      'worklet'
      const direction = armed.value
      armed.value = 0
      offset.value = withTiming(0, { duration: 180, easing: EASE_OUT })
      if (direction === -1) scheduleOnRN(onLeft)
      else if (direction === 1 && onRight) scheduleOnRN(onRight)
    },
    onFinalize: () => {
      'worklet'
      if (offset.value !== 0) offset.value = withTiming(0, { duration: 180, easing: EASE_OUT })
    },
  })

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }))
  const deleteLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-offset.value, [16, THRESHOLD], [0, 1], 'clamp'),
  }))
  const moveLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [16, THRESHOLD], [0, 1], 'clamp'),
  }))

  return (
    <View>
      <Animated.View
        style={[
          {
            position: 'absolute',
            right: 6,
            top: 0,
            bottom: 0,
            justifyContent: 'center',
            alignItems: 'flex-end',
          },
          deleteLabelStyle,
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: '#f87171' }}>Delete</Text>
          <Icon.trash color="#f87171" size={20} />
        </View>
      </Animated.View>
      {canRight && (
        <Animated.View
          style={[
            { position: 'absolute', left: 6, top: 0, bottom: 0, justifyContent: 'center' },
            moveLabelStyle,
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon.chapters color={colors.accentLight} size={20} />
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: colors.accentLight }}>
              {rightLabel}
            </Text>
          </View>
        </Animated.View>
      )}
      <GestureDetector gesture={pan}>
        <Animated.View style={[rowStyle, { backgroundColor: colors.ink }]}>{children}</Animated.View>
      </GestureDetector>
    </View>
  )
}
