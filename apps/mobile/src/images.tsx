// Pictures in notes. Each one gets a placeholder of the right aspect ratio before it loads, so the
// text around it doesn't jump, and fades in when it scrolls into view. Tapping one opens a full-screen
// viewer that grows out of the tapped picture: pinch to zoom, swipe down to close.

import { useEffect, useRef, useState } from 'react'
import { Image, Modal, Pressable, View, useWindowDimensions, type HostInstance } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler'
import { scheduleOnRN } from 'react-native-worklets'
import { fileUri } from './store'
import { EASE_OUT } from './motion'
import { useTheme } from './theme'

const DEFAULT_ASPECT = 4 / 3
// Width / height per image file, cached for the whole session.
const aspects = new Map<string, number>()
const waiting = new Map<string, Promise<number>>()

function loadAspect(name: string): Promise<number> {
  const known = aspects.get(name)
  if (known) return Promise.resolve(known)
  let pending = waiting.get(name)
  if (!pending) {
    pending = new Promise<number>((resolve) => {
      Image.getSize(
        fileUri(name),
        (width, height) => {
          const aspect = width / height || DEFAULT_ASPECT
          aspects.set(name, aspect)
          resolve(aspect)
        },
        () => resolve(DEFAULT_ASPECT),
      )
    })
    waiting.set(name, pending)
  }
  return pending
}

/** Looks up sizes before the images scroll into view, so the placeholders are right the first time. */
export function prefetchAspects(names: string[]) {
  for (const name of names) void loadAspect(name)
}

function useAspect(name: string): number {
  const [aspect, setAspect] = useState(() => aspects.get(name) ?? 0)
  useEffect(() => {
    let live = true
    if (!aspects.has(name))
      void loadAspect(name).then((loaded) => {
        if (live) setAspect(loaded)
      })
    return () => {
      live = false
    }
  }, [name])
  return aspect || aspects.get(name) || DEFAULT_ASPECT
}

/** A tapped image and where it is on screen, so the viewer can grow out of it. */
export interface Opened {
  name: string
  x: number
  y: number
  w: number
  h: number
  aspect: number
}

export function RevealImage({
  name,
  visible,
  onOpen,
  radius = 18,
}: {
  name: string
  visible: boolean
  onOpen?: (opened: Opened) => void
  radius?: number
}) {
  const { colors } = useTheme()
  const aspect = useAspect(name)
  const shown = useSharedValue(visible ? 1 : 0)
  const ref = useRef<HostInstance>(null)
  useEffect(() => {
    if (visible) shown.value = withTiming(1, { duration: 260, easing: EASE_OUT })
  }, [visible, shown])
  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: (1 - shown.value) * 8 }],
  }))
  const open = () =>
    ref.current?.measureInWindow((x, y, width, height) =>
      onOpen?.({ name, x, y, w: width, h: height, aspect }),
    )
  return (
    <View
      ref={ref}
      collapsable={false}
      style={{
        width: '100%',
        aspectRatio: aspect,
        borderRadius: radius,
        backgroundColor: colors.inkSurface,
        overflow: 'hidden',
        marginVertical: 8,
      }}
    >
      <Animated.View style={[{ flex: 1 }, style]}>
        <Pressable onPress={onOpen ? open : undefined} style={{ flex: 1 }}>
          <Image
            source={{ uri: fileUri(name) }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
        </Pressable>
      </Animated.View>
    </View>
  )
}

export function ImageViewer({ opened, onClose }: { opened: Opened | null; onClose: () => void }) {
  const [shown, setShown] = useState<Opened | null>(null)
  if (opened && opened !== shown) setShown(opened)
  if (!shown) return null
  return (
    <Viewer
      key={`${shown.name}:${shown.x}:${shown.y}`}
      opened={shown}
      onGone={() => {
        setShown(null)
        onClose()
      }}
    />
  )
}

function Viewer({ opened, onGone }: { opened: Opened; onGone: () => void }) {
  // Full screen: as wide as the screen, or at most 92% of its height.
  const screen = useWindowDimensions()
  let width = screen.width
  let height = screen.width / opened.aspect
  if (height > screen.height * 0.92) {
    height = screen.height * 0.92
    width = height * opened.aspect
  }
  const left = (screen.width - width) / 2
  const top = (screen.height - height) / 2

  const progress = useSharedValue(0) // 0 = where it was in the note, 1 = full screen
  const scale = useSharedValue(1)
  const scaleAtPinchStart = useSharedValue(1)
  const panX = useSharedValue(0)
  const panY = useSharedValue(0)
  const drag = useSharedValue(0) // swipe-down distance while not zoomed in
  useEffect(() => {
    progress.value = withTiming(1, { duration: 260, easing: EASE_OUT })
  }, [progress])

  const close = () => {
    'worklet'
    scale.value = withTiming(1, { duration: 200 })
    panX.value = withTiming(0, { duration: 200 })
    panY.value = withTiming(0, { duration: 200 })
    drag.value = withTiming(0, { duration: 220, easing: EASE_OUT })
    progress.value = withTiming(0, { duration: 220, easing: EASE_OUT }, (done) => {
      if (done) scheduleOnRN(onGone)
    })
  }

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet'
      scale.value = Math.min(4, Math.max(1, scaleAtPinchStart.value * e.scale))
    },
    onDeactivate: () => {
      'worklet'
      if (scale.value < 1.05) {
        scale.value = withTiming(1, { duration: 160 })
        panX.value = withTiming(0)
        panY.value = withTiming(0)
      }
      scaleAtPinchStart.value = scale.value
    },
  })
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet'
      if (scale.value > 1.01) {
        panX.value = e.translationX
        panY.value = e.translationY
      } else drag.value = Math.max(0, e.translationY)
    },
    onDeactivate: () => {
      'worklet'
      if (scale.value <= 1.01 && drag.value > 120) {
        close()
        return
      }
      drag.value = withTiming(0, { duration: 180, easing: EASE_OUT })
    },
  })
  const gestures = useSimultaneousGestures(pinch, pan)

  const lerp = (from: number, to: number, t: number) => {
    'worklet'
    return from + (to - from) * t
  }
  const imageStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: lerp(opened.x, left, progress.value),
    top: lerp(opened.y, top, progress.value),
    width: lerp(opened.w, width, progress.value),
    height: lerp(opened.h, height, progress.value),
    borderRadius: lerp(18, 0, progress.value),
    transform: [
      { translateX: panX.value },
      { translateY: panY.value + drag.value },
      { scale: scale.value * (1 - Math.min(drag.value / 2000, 0.15)) },
    ],
  }))
  const backdrop = useAnimatedStyle(() => ({
    opacity: progress.value * (1 - Math.min(drag.value / 400, 0.7)),
  }))

  return (
    <Modal visible transparent statusBarTranslucent animationType="none" onRequestClose={() => close()}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View
          style={[
            { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#000' },
            backdrop,
          ]}
        />
        <GestureDetector gesture={gestures}>
          <View style={{ flex: 1 }}>
            <Animated.Image source={{ uri: fileUri(opened.name) }} style={imageStyle} resizeMode="contain" />
          </View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  )
}
