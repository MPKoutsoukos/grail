// The few icons the app still uses (Lucide, one stroke weight) and grail's wordmark. Everything else is
// text, like the website.

import { Text } from 'react-native'
import { ArrowLeft, X, type LucideProps } from 'lucide-react-native'
import { fonts } from './theme'

export const STROKE = 1.75
const withDefaults = (LucideIcon: React.ComponentType<LucideProps>) => (props: LucideProps) => (
  <LucideIcon strokeWidth={STROKE} size={22} {...props} />
)

export const Icon = {
  back: withDefaults(ArrowLeft),
  close: withDefaults(X),
}

/** grail's wordmark: the word in Newsreader, gold, as on the app icon and the website. */
export function Wordmark({ size = 28, color }: { size?: number; color: string }) {
  return (
    <Text
      style={{
        fontFamily: fonts.serif,
        fontSize: size,
        lineHeight: size * 1.15,
        letterSpacing: -0.01 * size,
        color,
      }}
      accessibilityRole="header"
    >
      grail
    </Text>
  )
}
