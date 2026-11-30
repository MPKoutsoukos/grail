// Shared animations. All are timing-based (no springs), so nothing overshoots.

import { Easing, SlideInDown, withTiming } from 'react-native-reanimated'

export const EASE_OUT = Easing.out(Easing.cubic)
export const EASE_IN = Easing.in(Easing.cubic)

/** Screen enter: fade in while sliding 28 px from the right. */
export const screenIn = () => {
  'worklet'
  return {
    initialValues: { opacity: 0, transform: [{ translateX: 28 }] },
    animations: {
      opacity: withTiming(1, { duration: 200, easing: EASE_OUT }),
      transform: [{ translateX: withTiming(0, { duration: 220, easing: EASE_OUT }) }],
    },
  }
}

/** Screen exit: fade out while sliding 20 px to the right. */
export const screenOut = () => {
  'worklet'
  return {
    initialValues: { opacity: 1, transform: [{ translateX: 0 }] },
    animations: {
      opacity: withTiming(0, { duration: 150, easing: EASE_IN }),
      transform: [{ translateX: withTiming(20, { duration: 150, easing: EASE_IN }) }],
    },
  }
}

/** Bottom sheets slide up from the bottom edge. */
export const sheetIn = SlideInDown.duration(240).easing(EASE_OUT)

/** Press feedback: scale down to `to` on press, back to 1 on release. */
export const pressDown = (to: number) => withTiming(to, { duration: 90, easing: EASE_OUT })
export const pressUp = () => withTiming(1, { duration: 140, easing: EASE_OUT })
